import { calculateFighterMultiplier, winningsRules } from "@/shared-game-rules/betting-rules";
import { NextFight } from "./next-fight";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";

// The monitor's page up close, with everything bigger, for anybody who would rather not bet on a
// small screen. It never has to be opened to bet.
export function NextFightPage() {
  const { weekFighters } = useOffice().gameView;

  return (
    <>
      <PageTitle>Next Fight Fighters</PageTitle>
      <NextFight isEnlarged />
      <details>
        <summary>How bets pay</summary>
        <p>
          Nothing is taken now. When the fight ends, the stake is taken from whatever money you have
          then. A win pays ${winningsRules.baseAmount} plus {winningsRules.stakeMultiplier} times
          the stake plus ${winningsRules.amountPerPublicity} per point of the fighters&rsquo; total
          publicity, all multiplied by{" "}
          {Number(calculateFighterMultiplier(weekFighters.length).toFixed(2))} for this week&rsquo;s{" "}
          {weekFighters.length} fighters. Managing the winner earns at least $
          {winningsRules.ownedWinnerAmount}, with or without a bet. Rivals see who you backed and
          the size on fight day, but never the amount.
        </p>
        <p>
          The fight is still a placeholder that picks a living fighter at random, so nobody is a
          favourite.
        </p>
      </details>
    </>
  );
}
