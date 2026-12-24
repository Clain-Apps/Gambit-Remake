import { GamePicture } from "@/client/ui/game-picture";
import { abilityDefinitions, victoryAbilityNames } from "@/shared-game-rules/ability-definitions";
import { explainAbilityBlock } from "@/shared-game-rules/explain-order-block";
import styles from "./how-to-win-page.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { goldVictoryPictures } from "./pictures/office-pictures";

type VictoryAbilityName = (typeof victoryAbilityNames)[number];

const shortRules: Record<VictoryAbilityName, string> = {
  "wealth-victory": "A richer rival with equal or better lawyers can stop you.",
  "sinister-victory": "Beat average rival strength.",
  "domination-victory": "Manage the knockout winner.",
};

// The sign from the wall, close enough to read. Each way to win opens its own card, which explains it
// in full and is the only place to try it.
export function HowToWinPage() {
  const { gameView, openPage } = useOffice();
  const { weekNumber, maximumWeekNumber } = gameView;

  return (
    <div className={styles.plaque}>
      <PageTitle>How to Win</PageTitle>
      <p className={styles.weeks}>
        Week {weekNumber} of {maximumWeekNumber} · {describeOpening(weekNumber)}
      </p>
      {victoryAbilityNames.map((abilityName) => (
        <WayToWin key={abilityName} abilityName={abilityName} />
      ))}
      <p className={styles.otherEndings}>
        Each also takes 1 action of your own. You win too if every other manager gives up. After
        week {maximumWeekNumber}, nobody wins.
      </p>
      <button
        type="button"
        className={styles.giveUp}
        onClick={() => openPage({ name: "order", abilityName: "give-up" })}
      >
        Give up
      </button>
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
  const status = isSubmitted ? "Submitted" : isReady ? "Ready" : "Locked";

  return (
    <button
      type="button"
      className={styles.wayToWin}
      data-status={status}
      onClick={() => openPage({ name: "order", abilityName })}
    >
      <span className={styles.name}>{label.replace(" Victory", "")}</span>
      <GamePicture image={goldVictoryPictures[abilityName]} className={styles.emblem} />
      <span className={styles.conditions}>
        <strong>
          ${moneyCost.toLocaleString("en-US")}
          {requiredProfession && ` + ${requiredProfession}`}
        </strong>
        <span>{shortRules[abilityName]}</span>
      </span>
      <span className={styles.status}>{status}</span>
    </button>
  );
}
