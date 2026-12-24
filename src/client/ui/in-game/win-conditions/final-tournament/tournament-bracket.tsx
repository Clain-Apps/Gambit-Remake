import type {
  TournamentFighter,
  TournamentMatch,
  TournamentRound,
} from "@/shared-types/game/win-conditions";
import styles from "./tournament-bracket.module.scss";

const rounds: TournamentRound[] = ["quarter-final", "semi-final", "final"];

const roundNames: Record<TournamentRound, string> = {
  "quarter-final": "Quarter final",
  "semi-final": "Semi final",
  final: "The final",
};

export function describeRound(round: TournamentRound): string {
  return roundNames[round];
}

// The board: who has won so far, and who fights next.
export function TournamentBracket({
  matches,
  currentMatchIndex,
}: {
  matches: TournamentMatch[];
  currentMatchIndex: number;
}) {
  const currentMatch = matches[currentMatchIndex];
  const [one, other] = currentMatch.fighters;

  return (
    <section className={styles.board}>
      <h2>Final Tournament</h2>
      <div className={styles.rounds}>
        {rounds.map((round) => (
          <ol key={round} className={styles.round} aria-label={describeRound(round)}>
            {matches
              .filter((match) => match.round === round)
              .map((match, index) => (
                <li
                  key={index}
                  className={styles.match}
                  aria-current={match === currentMatch || undefined}
                >
                  {match.fighters.map((fighter, side) => (
                    <BracketFighter key={side} fighter={fighter} match={match} />
                  ))}
                </li>
              ))}
          </ol>
        ))}
      </div>
      <p role="status" className={styles.nextFight}>
        <span>{describeRound(currentMatch.round)}</span>
        {one?.name} <small>against</small> {other?.name}
      </p>
    </section>
  );
}

function BracketFighter({
  fighter,
  match: { winnerId },
}: {
  fighter: TournamentFighter | null;
  match: TournamentMatch;
}) {
  if (fighter === null) return <p className={styles.fighter}>&ndash;</p>;
  return (
    <p
      className={styles.fighter}
      data-out={(winnerId !== null && winnerId !== fighter.id) || undefined}
    >
      <strong>{fighter.name}</strong>
      <span>{fighter.manager.name}</span>
    </p>
  );
}
