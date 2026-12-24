import { GamePicture } from "@/client/ui/game-picture";
import {
  abilityDefinitions,
  tournamentFighterCount,
  victoryAbilityNames,
} from "@/shared-game-rules/ability-definitions";
import { explainAbilityBlock } from "@/shared-game-rules/explain-order-block";
import styles from "./how-to-win-page.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { goldVictoryPictures } from "./pictures/office-pictures";

type VictoryAbilityName = (typeof victoryAbilityNames)[number];

// Short enough for the whole sign to fit on a phone. The card for each way has the exact rules.
const shortRules: Record<VictoryAbilityName, { effect: string; risk: string }> = {
  "wealth-victory": {
    effect:
      "You win unless one rival has both more money than you have left, and lawyers at least as skilled as yours.",
    risk: "If it fails, the money is gone, but you may try again another week.",
  },
  "sinister-victory": {
    effect:
      "Your strength is your thugs' skill, plus twice your hitmen's. You win if it beats the average rival's.",
    risk: "If it fails, the money is gone, but you may try again another week.",
  },
  "domination-victory": {
    effect: `The ${tournamentFighterCount} contracted fighters with the best records meet in a knockout tournament. Whoever manages the champion wins.`,
    risk: "You pay for it, but a rival's fighter may win.",
  },
};

// The sign from the wall, close enough to read. Each way to win opens its own card, which shows
// how far along you are and is the only place to try it.
export function HowToWinPage() {
  const { weekNumber } = useOffice().gameView;

  return (
    <div className={styles.plaque}>
      <PageTitle>How to Win</PageTitle>
      <p className={styles.weeks}>
        Week {weekNumber} · {describeOpening(weekNumber)}
      </p>
      {victoryAbilityNames.map((abilityName) => (
        <WayToWin key={abilityName} abilityName={abilityName} />
      ))}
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
  const { effect, risk } = shortRules[abilityName];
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
        <span>{effect}</span>
        <span className={styles.risk}>{risk}</span>
      </span>
      <span className={styles.status}>{status}</span>
    </button>
  );
}
