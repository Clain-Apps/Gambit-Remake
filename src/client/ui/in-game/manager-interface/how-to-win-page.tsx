import { GameGuide } from "@/client/ui/game-guide/game-guide";
import { GamePicture } from "@/client/ui/game-picture";
import {
  abilityDefinitions,
  victoryAbilityNames,
  victoryGoals,
  type VictoryAbilityName,
} from "@/shared-game-rules/ability-definitions";
import { isAbilityInMode } from "@/shared-game-rules/game-modes";
import { explainAbilityBlock } from "@/shared-game-rules/explain-order-block";
import styles from "./how-to-win-page.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { goldVictoryPictures } from "./pictures/office-pictures";

// The sign from the wall, close enough to read. Each way to win opens its own card, which shows
// how far along you are and is the only place to try it.
export function HowToWinPage() {
  const { weekNumber, gameMode } = useOffice().gameView;

  return (
    <div className={styles.plaque}>
      <PageTitle>How to Win</PageTitle>
      <p className={styles.weeks}>
        Week {weekNumber} · {describeOpening(weekNumber)}
      </p>
      {victoryAbilityNames
        .filter((abilityName) => isAbilityInMode(gameMode, abilityName))
        .map((abilityName) => (
          <WayToWin key={abilityName} abilityName={abilityName} />
        ))}
      <GameGuide rootTopicId="winning" />
    </div>
  );
}

function describeOpening(weekNumber: number): string {
  const openingWeeks = victoryAbilityNames.map(
    (abilityName) => abilityDefinitions[abilityName].availableFromWeek ?? 1,
  );
  const openingWeek = Math.min(...openingWeeks);
  return weekNumber >= openingWeek ? "Open now" : `Opens week ${openingWeek}`;
}

function WayToWin({ abilityName }: { abilityName: VictoryAbilityName }) {
  const { gameView, openPage } = useOffice();
  const { label, moneyCost, requiredProfession } = abilityDefinitions[abilityName];
  const isSubmitted = gameView.office.orders.some((order) => order.abilityName === abilityName);
  const isReady = explainAbilityBlock(gameView, abilityName) === null;
  const announcedAttempt = gameView.announcedVictoryAttempts.find(
    ({ kind, manager }) => abilityName === `${kind}-victory` && manager.id === gameView.playerId,
  );
  const status =
    isSubmitted || announcedAttempt !== undefined ? "Submitted" : isReady ? "Ready" : "Locked";

  return (
    <button
      type="button"
      className={styles.wayToWin}
      data-status={status}
      onClick={() => openPage({ name: "order", abilityName })}
    >
      <GamePicture image={goldVictoryPictures[abilityName]} className={styles.emblem} />
      <span className={styles.name}>{label.replace(" Victory", "")}</span>
      <span className={styles.price}>
        ${moneyCost.toLocaleString("en-US")}
        {requiredProfession && ` + ${requiredProfession}`}
      </span>
      <span className={styles.goal}>{victoryGoals[abilityName]}</span>
      <span className={styles.status}>
        {announcedAttempt === undefined
          ? status
          : `Decided in week ${announcedAttempt.decisionWeek}`}
      </span>
    </button>
  );
}
