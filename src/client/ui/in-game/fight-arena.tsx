import type { PastFight } from "@/shared-types/game/player-game-view";

// Placeholder: shows the result only, with no fight on screen.
export function FightArena({ fight }: { fight: PastFight }) {
  return (
    <af-panel>
      <af-heading level="2">Fight day</af-heading>
      <p>{fight.fighters.map((fighter) => fighter.name).join(" vs ")}</p>
      <p>
        Winner: <strong>{fight.winner.name}</strong>
      </p>
    </af-panel>
  );
}
