import type { PastFight } from "@/shared-types/game/player-game-view";

export function LastWeekReport({ lastWeekFight }: { lastWeekFight: PastFight }) {
  const { winner, weekNumber } = lastWeekFight;

  return (
    <af-panel>
      <af-heading level="2">Last week&rsquo;s report</af-heading>
      {winner === null ? (
        <p>The week {weekNumber} fight was a draw.</p>
      ) : (
        <p>
          <strong>{winner.name}</strong> won the week {weekNumber} fight.
        </p>
      )}
    </af-panel>
  );
}
