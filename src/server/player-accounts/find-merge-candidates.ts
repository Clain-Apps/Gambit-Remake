import type {
  MergeCandidate,
  MergeRules,
} from "@/shared-types/player-connections-lab/lab-messages";
import { isSameNetwork } from "./likely-match";
import { normalizePlayerName } from "./player-name";
import type { PlayerRecord } from "./player-records";

type Clue = keyof typeof clues;

// What each clue adds to or takes from the chance that two records are one person. The lab shows this
// table, so it is the only place the numbers are set.
const clues = {
  sameName: { points: 40, meaning: "Same name, ignoring capitals, spaces, accents and emoji" },
  similarName: { points: 25, meaning: "One name starts with the other, or differs by one letter" },
  sharedDevice: { points: 15, meaning: "Both have played in the same browser" },
  sameNetwork: { points: 20, meaning: "Seen on the same network" },
  sameBrowser: { points: 10, meaning: "An identical browser and system" },
  sameLanguage: { points: 5, meaning: "Same language settings" },
  sameManager: { points: 5, meaning: "Chose the same manager" },
  bothOnline: {
    points: -40,
    meaning: "Both connected right now, and one person plays on one page at a time",
  },
} as const;

const flagAt = 60;
const lookAt = 45;

export const mergeRules: MergeRules = {
  clues: Object.values(clues),
  flagAt,
  lookAt,
  conditions: [
    "Two records are only compared if their names are the same or similar. Friends in one room share a network, a language and often a kind of phone.",
    "A pair is never listed once one of them has answered that they are not the other.",
    "Nothing is ever joined from this score. Joining needs both passkeys, or a yes from the other device.",
  ],
};

// Every pair that might be one person, the likeliest first.
export function findMergeCandidates(
  records: PlayerRecord[],
  onlinePlayerIds: ReadonlySet<string>,
): MergeCandidate[] {
  return records
    .flatMap((first, index) =>
      records.slice(index + 1).flatMap((second) => compare(first, second) ?? []),
    )
    .toSorted((first, second) => second.score - first.score);

  function compare(first: PlayerRecord, second: PlayerRecord): MergeCandidate | undefined {
    if (hasSaidNo(first, second) || hasSaidNo(second, first)) return undefined;
    const nameClue = compareNames(first.name, second.name);
    if (nameClue === undefined) return undefined;

    const found: Clue[] = [nameClue];
    if (shares(first, second, (use) => use.deviceFingerprint)) found.push("sharedDevice");
    const isOnSameNetwork = first.devices.some(
      ({ ipAddress }) =>
        ipAddress !== undefined &&
        second.devices.some(
          (other) => other.ipAddress !== undefined && isSameNetwork(ipAddress, other.ipAddress),
        ),
    );
    if (isOnSameNetwork) found.push("sameNetwork");
    if (shares(first, second, (use) => use.device)) found.push("sameBrowser");
    if (shares(first, second, (use) => use.language)) found.push("sameLanguage");
    if (first.manager !== undefined && first.manager === second.manager) found.push("sameManager");
    if (onlinePlayerIds.has(first.playerId) && onlinePlayerIds.has(second.playerId)) {
      found.push("bothOnline");
    }

    const score = found.reduce((total, clue) => total + clues[clue].points, 0);
    if (score < lookAt) return undefined;
    return {
      playerIds: [first.playerId, second.playerId],
      names: [first.name, second.name],
      score,
      isFlagged: score >= flagAt,
      clues: found.map((clue) => clues[clue]),
      nextStep: readNextStep(first, second, nameClue),
    };
  }

  function hasSaidNo(asker: PlayerRecord, asked: PlayerRecord): boolean {
    const request = asker.linkRequest;
    return request?.toPlayerId === asked.playerId && request.answer === "different";
  }

  function shares(
    first: PlayerRecord,
    second: PlayerRecord,
    read: (use: PlayerRecord["devices"][number]) => string | undefined,
  ): boolean {
    const values = new Set(first.devices.flatMap((use) => read(use) ?? []));
    return second.devices.some((use) => {
      const value = read(use);
      return value !== undefined && values.has(value);
    });
  }

  function readNextStep(
    first: PlayerRecord,
    second: PlayerRecord,
    nameClue: "sameName" | "similarName",
  ): string {
    if (nameClue === "similarName") {
      return "Nothing happens by itself: players can only join two records with the same name.";
    }
    const savedCount = [first, second].filter(({ passkeys }) => passkeys.length > 0).length;
    if (savedCount === 2) {
      return "Both are saved: they can join them under “Saved yourself twice?” by showing both passkeys.";
    }
    return "The newer one is asked “Played as … before?” if it has one device, no passkey and the same network.";
  }
}

function compareNames(
  firstName: string,
  secondName: string,
): "sameName" | "similarName" | undefined {
  const first = normalizePlayerName(firstName);
  const second = normalizePlayerName(secondName);
  if (first === second) return "sameName";
  const [shorter, longer] = first.length <= second.length ? [first, second] : [second, first];
  // Very short names are too alike by chance.
  if (shorter.length < 3) return undefined;
  if (longer.startsWith(shorter) || differsByOneLetter()) return "similarName";
  return undefined;

  function differsByOneLetter(): boolean {
    if (longer.length - shorter.length > 1) return false;
    let start = 0;
    while (start < shorter.length && shorter[start] === longer[start]) start += 1;
    const skipped = shorter.length === longer.length ? 1 : 0;
    return shorter.slice(start + skipped) === longer.slice(start + 1);
  }
}
