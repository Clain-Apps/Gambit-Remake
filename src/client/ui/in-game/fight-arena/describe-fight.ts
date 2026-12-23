import type {
  FightEvent,
  FightRecording,
  RecordedFighter,
} from "@/shared-types/game/fight-recording";
import type { FighterAtTime } from "./read-fight-at";

const calloutMilliseconds = 650;
const commentaryMilliseconds = 5000;
const counterMilliseconds = 2000;

const calloutWords: Partial<Record<FightEvent["kind"], string>> = {
  "punch-landed": "Hit!",
  "kick-landed": "Smash!",
  "attack-blocked": "Blocked",
  "attack-dodged": "Dodged",
};

export type Callout = { fighterId: string; word: string; age: number; isHit: boolean };

// The words that pop up over whoever was just attacked. Age runs from 0 to 1.
export function listCallouts({ events }: FightRecording, milliseconds: number): Callout[] {
  return events.flatMap(({ at, kind, fighterId, otherFighterId }) => {
    const isCounter = kind.endsWith("-landed") && hasJustStoppedAttack(events, fighterId, at);
    const word = isCounter ? "Counter!" : calloutWords[kind];
    const age = (milliseconds - at) / calloutMilliseconds;
    if (word === undefined || otherFighterId === null || age < 0 || age >= 1) return [];
    return [{ fighterId: otherFighterId, word, age, isHit: kind.endsWith("-landed") }];
  });
}

// Blocking or dodging leaves the attacker open for a moment, and clever fighters wait for that.
function hasJustStoppedAttack(events: FightEvent[], fighterId: string, at: number): boolean {
  return events.some(
    (event) =>
      (event.kind === "attack-blocked" || event.kind === "attack-dodged") &&
      event.otherFighterId === fighterId &&
      event.at < at &&
      at - event.at < counterMilliseconds,
  );
}

// The latest thing worth saying aloud, for a few seconds.
export function readCommentary(
  { events, fighters, winnerId, durationMilliseconds }: FightRecording,
  milliseconds: number,
): string {
  if (milliseconds >= durationMilliseconds) {
    return winnerId === null ? "It's a draw!" : `${readName(fighters, winnerId)} wins!`;
  }
  const event = events.findLast(
    ({ at, kind }) =>
      (kind === "knocked-out" || kind === "rampage-started") &&
      at <= milliseconds &&
      milliseconds - at < commentaryMilliseconds,
  );
  if (event === undefined) return "";
  const name = readName(fighters, event.fighterId);
  if (event.kind === "rampage-started") return `${name} goes on a rampage!`;
  return `${name} is knocked out by ${readName(fighters, event.otherFighterId)}!`;
}

export function describeFighter({ pose, mood }: FighterAtTime): string {
  if (pose === "knocked-out") return "Knocked out";
  if (pose === "victorious") return "Winner";
  if (pose === "being-sick") return "Being sick";
  if (pose === "flinching") return "In pain";
  if (mood === "rampaging") return "On a rampage";
  if (mood === "hallucinating") return "Seeing things";
  if (pose === "recovering") return "Catching breath";
  return "";
}

function readName(fighters: RecordedFighter[], fighterId: string | null): string {
  return fighters.find(({ id }) => id === fighterId)?.name ?? "Somebody";
}
