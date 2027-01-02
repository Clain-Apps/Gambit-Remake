import type {
  MergeCandidate,
  MergeRules,
} from "@/shared-types/player-connections-lab/lab-messages";
import styles from "./player-connections-lab.module.scss";

// The pairs that might be one person, and how the server scores them.
export function MergeCandidates({
  candidates,
  rules,
}: {
  candidates: MergeCandidate[];
  rules: MergeRules;
}) {
  return (
    <section>
      <h2>Possibly the same person ({candidates.length})</h2>
      {candidates.length === 0 && <p>No two records look alike enough.</p>}
      {candidates.map((candidate) => (
        <article key={candidate.playerIds.join()} className={styles.candidate}>
          <h3>
            {candidate.names.join(" and ")} · {candidate.score} points ·{" "}
            {candidate.isFlagged ? "Potential merge" : "Worth a look"}
          </h3>
          <p>{candidate.playerIds.map((playerId) => playerId.slice(0, 8)).join(" and ")}</p>
          <ul>
            {candidate.clues.map((clue) => (
              <li key={clue.meaning}>
                <strong>{formatPoints(clue.points)}</strong> {clue.meaning}
              </li>
            ))}
          </ul>
          <p>{candidate.nextStep}</p>
        </article>
      ))}
      <details className={styles.rules}>
        <summary>
          <strong>How the score works</strong>
        </summary>
        <p>
          {rules.flagAt} points or more is a potential merge, and {rules.lookAt} or more is worth a
          look.
        </p>
        <ul>
          {rules.clues.map((clue) => (
            <li key={clue.meaning}>
              <strong>{formatPoints(clue.points)}</strong> {clue.meaning}
            </li>
          ))}
        </ul>
        <ul>
          {rules.conditions.map((condition) => (
            <li key={condition}>{condition}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}

function formatPoints(points: number): string {
  return points > 0 ? `+${points}` : `−${Math.abs(points)}`;
}
