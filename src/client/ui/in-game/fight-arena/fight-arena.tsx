import type { FightPlayback, PlayerGameView } from "@/shared-types/game/player-game-view";
import { FightPanels } from "./fight-panels/fight-panels";
import { FightShow } from "./fight-show";

// Fight day: everybody watches the same fight at the same time, with the bets
// and what this player knows around it. What it did to their money is on their phone afterwards.
export function FightArena({
  fight,
  gameView,
}: {
  fight: FightPlayback;
  gameView: PlayerGameView;
}) {
  // The server records the result once the fight has been shown.
  const isDecided = gameView.pastFights.at(-1)?.weekNumber === gameView.weekNumber;

  return (
    <FightShow
      label="Fight day"
      fight={fight}
      weekNumber={gameView.weekNumber}
      identities={gameView.weekFighters}
      managers={gameView.players}
      isDecided={isDecided}
      panels={<FightPanels gameView={gameView} recording={fight.recording} />}
    />
  );
}
