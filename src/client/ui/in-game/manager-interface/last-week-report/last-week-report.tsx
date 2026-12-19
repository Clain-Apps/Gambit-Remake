import type { PastFight } from "@/shared-types/game/game-state";

export function LastWeekReport({ lastWeekFight }: { lastWeekFight: PastFight }) {
  return (
    <af-panel>
      <af-heading level="2">Last week&rsquo;s report</af-heading>
      <p>
        <strong>{lastWeekFight.winner.name}</strong> won the week {lastWeekFight.weekNumber} fight.
      </p>
    </af-panel>
  );
}
