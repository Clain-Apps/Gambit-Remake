import { abilityDefinitions, timingDescriptions } from "@/shared-game-rules/ability-definitions";
import { AbilityList, listAbilitiesForPerformer } from "./ability-list";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";

export function MyActionsPage() {
  const { gameView, openPage } = useOffice();
  const { playerId, office } = gameView;
  const { remaining, capacity } = office.personalTime;

  return (
    <>
      <PageTitle>My Actions</PageTitle>
      <p>
        My Time: {remaining} of {capacity} free this week. Each action below takes 1. Employees use
        their own time, not yours.
      </p>
      <p>
        Cash: ${office.money}.
        {office.isInJail && " You are in jail this week, so you have no time of your own."}
      </p>

      <af-heading level="3">What you can do yourself</af-heading>
      <AbilityList names={listAbilitiesForPerformer(true)} performerId={playerId} />

      <af-heading level="3">Orders this week</af-heading>
      {office.orders.length === 0 && <p>None yet.</p>}
      <ul className={styles.plainList}>
        {office.orders.map(({ id, abilityName, performerName, targetName, isResolved }) => {
          const { label, timing } = abilityDefinitions[abilityName];
          return (
            <li key={id}>
              {label}
              {targetName !== null && `: ${targetName}`}, by {performerName}.{" "}
              {isResolved ? "Done." : `Waiting. ${timingDescriptions[timing]}.`}
            </li>
          );
        })}
      </ul>

      <div className={styles.buttonRow}>
        <button type="button" onClick={() => openPage({ name: "my-team" })}>
          My Team
        </button>
        <button type="button" onClick={() => openPage({ name: "how-to-win" })}>
          How to Win
        </button>
      </div>
    </>
  );
}
