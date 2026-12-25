import { abilityDefinitions, timingDescriptions } from "@/shared-game-rules/ability-definitions";
import { AbilityList, listAbilitiesForPerformer, PageTile } from "./ability-list";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { tryToWinPicture } from "./pictures/ability-pictures";

export function MyActionsPage() {
  const { gameView, openPage } = useOffice();
  const { playerId, office } = gameView;
  const { remaining, capacity } = office.personalTime;

  return (
    <>
      <header className={styles.cardHeader}>
        <PageTitle>My Actions</PageTitle>
      </header>
      <p className={styles.numberStrip}>
        <span>
          My time{" "}
          <strong>
            {remaining} / {capacity} free
          </strong>
        </span>
        <span>
          Cash <strong>${office.money}</strong>
        </span>
      </p>
      {office.isInJail && <p>You are in jail this week, so you have no time of your own.</p>}

      <AbilityList
        // Giving up is only possible, and only worth offering, without any money.
        names={[
          ...listAbilitiesForPerformer(true),
          ...(office.money <= 0 && !office.hasGivenUp ? (["give-up"] as const) : []),
        ]}
        performerId={playerId}
        isLargeGrid
        lastTile={
          <PageTile
            image={tryToWinPicture}
            caption="Try to Win"
            onOpen={() => openPage({ name: "how-to-win" })}
          />
        }
      />

      <button
        type="button"
        className={styles.guideLink}
        onClick={() => openPage({ name: "how-the-game-works" })}
      >
        How the game works ›
      </button>

      <section className={styles.cardSection}>
        <h3>Orders this week</h3>
        {office.orders.length === 0 && <p className={styles.quietText}>No orders yet.</p>}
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
      </section>
    </>
  );
}
