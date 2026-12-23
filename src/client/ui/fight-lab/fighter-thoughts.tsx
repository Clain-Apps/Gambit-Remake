import type { LoggedDecision } from "@/fight-simulation/decision-log";
import type { WeightedChoice } from "@/fight-simulation/weighted-choice";
import type { FighterAtTime } from "@/client/ui/in-game/fight-arena/read-fight-at";
import styles from "./fight-lab.module.scss";

// What one fighter knew, wanted and weighed up at their latest decision.
export function FighterThoughts({
  fighterAtTime,
  decisions,
  milliseconds,
}: {
  fighterAtTime: FighterAtTime;
  decisions: LoggedDecision[];
  milliseconds: number;
}) {
  const { fighter, stamina, energy, spirit } = fighterAtTime;
  const ownDecisions = decisions.filter(
    ({ fighterId, at }) => fighterId === fighter.id && at <= milliseconds,
  );
  const latest = ownDecisions.at(-1);
  const plan = ownDecisions.findLast(({ intentionChoice }) => intentionChoice !== null);
  if (latest === undefined) return <p>No decisions yet.</p>;

  const { situation } = latest;
  const known = situation.knownOpponents.map(
    ({ name, isBehind, gap, seenSecondsAgo }) =>
      `${name} ${isBehind ? "behind" : "in front"}, ${Math.round(gap)} away${
        seenSecondsAgo > 0.1 ? `, last seen ${seenSecondsAgo.toFixed(1)}s ago` : ""
      }`,
  );
  return (
    <div className={styles.thoughts}>
      <p>
        <strong>
          Wants to {latest.intention}. Chose to {latest.action.replaceAll("-", " ")}
          {situation.opponentName && `, with ${situation.opponentName} in mind`}.
        </strong>
      </p>
      <dl>
        <dt>Condition</dt>
        <dd>
          Stamina {asPercentage(stamina)}, energy {asPercentage(energy)}, spirit {spirit} of 5
        </dd>
        <dt>Knows of</dt>
        <dd>
          {known.length === 0 ? "Nobody" : known.join("; ")}
          {situation.unaccountedFor > 0 && ` (${situation.unaccountedFor} unaccounted for)`}
        </dd>
        <dt>Judges</dt>
        <dd>
          Danger {asPercentage(situation.danger)}, surrounded {asPercentage(situation.surrounded)},
          risk from behind {asPercentage(situation.riskFromBehind)}, needs rest{" "}
          {asPercentage(situation.recoveryNeed)}, safe to rest{" "}
          {asPercentage(situation.recoverySafety)}
          {situation.isTrapped && ", trapped"}
          {situation.mainThreatName && `, main threat ${situation.mainThreatName}`}
        </dd>
      </dl>
      {plan?.intentionChoice && (
        <ChoiceList
          title={`Plan, made at ${(plan.at / 1000).toFixed(1)}s`}
          choice={plan.intentionChoice}
        />
      )}
      <ChoiceList
        title={`Action, chosen at ${(latest.at / 1000).toFixed(1)}s`}
        choice={latest.actionChoice}
      />
    </div>
  );
}

function ChoiceList({ title, choice }: { title: string; choice: WeightedChoice<string> }) {
  const options = choice.options
    .filter(({ probability }) => probability >= 0.005)
    .toSorted((one, other) => other.probability - one.probability);
  return (
    <section>
      <h3>{title}</h3>
      {options.map(({ name, probability, considerations }) => (
        <details key={name}>
          <summary data-chosen={name === choice.chosen || undefined}>
            {asPercentage(probability)} {name.replaceAll("-", " ")}
          </summary>
          <ul>
            {considerations.map(({ reason, amount }) => (
              <li key={reason}>
                {reason}: {amount > 0 ? "+" : ""}
                {amount.toFixed(1)}
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}

function asPercentage(share: number): string {
  return `${Math.round(share * 100)}%`;
}
