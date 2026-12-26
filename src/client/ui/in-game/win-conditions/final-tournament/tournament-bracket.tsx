import { GamePicture } from "@/client/ui/game-picture";
import type {
  TournamentFighter,
  TournamentMatch,
  TournamentRound,
} from "@/shared-types/game/win-conditions";
import {
  tournamentBoardLandscapePicture,
  tournamentBoardPortraitPicture,
} from "./tournament-board-pictures";
import {
  landscapeSlotPlaces,
  portraitSlotPlaces,
  type TournamentBoardSlotPlace,
} from "./tournament-board-slots";
import styles from "./tournament-bracket.module.scss";

const roundNames: Record<TournamentRound, string> = {
  "quarter-final": "Quarter final",
  "semi-final": "Semi final",
  final: "The final",
};

export function describeRound(round: TournamentRound): string {
  return roundNames[round];
}

type BoardSlot = {
  fighter: TournamentFighter | null;
  isOut: boolean;
  isCurrent: boolean;
};

// The painted board: who has won so far, and who fights next. After the final the champion film plays.
export function TournamentBracket({
  matches,
  currentMatchIndex,
}: {
  matches: TournamentMatch[];
  currentMatchIndex: number;
}) {
  const currentMatch = matches[currentMatchIndex] ?? emptyMatch("quarter-final");
  const slots = readBoardSlots(matches, currentMatch);
  const [one, other] = currentMatch.fighters;

  return (
    <section className={styles.board}>
      <h2 className="visually-hidden">Final Tournament</h2>
      <PaintedBoard
        className={styles.portraitPainting}
        picture={tournamentBoardPortraitPicture}
        places={portraitSlotPlaces}
        slots={orderPortraitSlots(slots)}
      />
      <PaintedBoard
        className={styles.landscapePainting}
        picture={tournamentBoardLandscapePicture}
        places={landscapeSlotPlaces}
        slots={orderLandscapeSlots(slots)}
      />
      <p role="status" className="visually-hidden">
        {describeRound(currentMatch.round)}: {one?.name} against {other?.name}
      </p>
    </section>
  );
}

function PaintedBoard({
  className,
  picture,
  places,
  slots,
}: {
  className: string;
  picture: typeof tournamentBoardPortraitPicture;
  places: TournamentBoardSlotPlace[];
  slots: BoardSlot[];
}) {
  return (
    <div className={className}>
      <GamePicture image={picture} className={styles.painting} />
      {places.map((place, index) => (
        <NameOnPlate key={index} place={place} slot={slots[index] ?? emptySlot()} />
      ))}
    </div>
  );
}

function NameOnPlate({ place, slot }: { place: TournamentBoardSlotPlace; slot: BoardSlot }) {
  const { fighter, isOut, isCurrent } = slot;
  return (
    <p
      className={styles.slot}
      style={{
        left: `${place.left}%`,
        top: `${place.top}%`,
        width: `${place.width}%`,
        height: `${place.height}%`,
      }}
      data-out={isOut || undefined}
      aria-current={isCurrent || undefined}
    >
      {fighter === null ? null : (
        <>
          <strong>{fighter.name}</strong>
          <span>{fighter.manager.name}</span>
        </>
      )}
    </p>
  );
}

function readBoardSlots(matches: TournamentMatch[], currentMatch: TournamentMatch) {
  const quarterFinals = matches.filter(({ round }) => round === "quarter-final");
  const semiFinals = matches.filter(({ round }) => round === "semi-final");
  const finalMatch = matches.find(({ round }) => round === "final") ?? emptyMatch("final");

  const firstRound = quarterFinals.flatMap((match) =>
    match.fighters.map((fighter) =>
      makeSlot(fighter, hasLost(fighter, match), isInMatch(fighter, currentMatch)),
    ),
  );
  const quarterFinalWinners = quarterFinals.map((match, index) => {
    const winner = readWinner(match);
    const semiFinal = semiFinals[Math.floor(index / 2)];
    return makeSlot(winner, hasLost(winner, semiFinal), isInMatch(winner, currentMatch));
  });
  const finalists = finalMatch.fighters.map((fighter) =>
    makeSlot(fighter, hasLost(fighter, finalMatch), isInMatch(fighter, currentMatch)),
  );

  return { firstRound, quarterFinalWinners, finalists };
}

function orderPortraitSlots({
  firstRound,
  quarterFinalWinners,
  finalists,
}: ReturnType<typeof readBoardSlots>): BoardSlot[] {
  return [...firstRound, ...quarterFinalWinners, ...finalists];
}

function orderLandscapeSlots({
  firstRound,
  quarterFinalWinners,
  finalists,
}: ReturnType<typeof readBoardSlots>): BoardSlot[] {
  return [
    ...firstRound.slice(0, 4),
    ...quarterFinalWinners.slice(0, 2),
    finalists[0] ?? emptySlot(),
    finalists[1] ?? emptySlot(),
    ...quarterFinalWinners.slice(2, 4),
    ...firstRound.slice(4, 8),
  ];
}

function makeSlot(
  fighter: TournamentFighter | null,
  isOut: boolean,
  isCurrent: boolean,
): BoardSlot {
  return { fighter, isOut, isCurrent };
}

function emptySlot(): BoardSlot {
  return { fighter: null, isOut: false, isCurrent: false };
}

function emptyMatch(round: TournamentRound): TournamentMatch {
  return { round, fighters: [null, null], winnerId: null };
}

function readWinner(match: TournamentMatch): TournamentFighter | null {
  if (match.winnerId === null) return null;
  return match.fighters.find((fighter) => fighter?.id === match.winnerId) ?? null;
}

function hasLost(fighter: TournamentFighter | null, match: TournamentMatch | undefined): boolean {
  return (
    fighter !== null &&
    match !== undefined &&
    match.winnerId !== null &&
    match.winnerId !== fighter.id
  );
}

function isInMatch(fighter: TournamentFighter | null, match: TournamentMatch): boolean {
  return fighter !== null && match.fighters.some((entrant) => entrant?.id === fighter.id);
}
