import type { FightPlayback, PlayerGameView } from "@/shared-types/game/player-game-view";
import { FightShow } from "./fight-show";
import type { SoundChoice } from "./fight-sounds/sound-switch";

// Fight day: everybody watches the same fight at the same time. What it did to their money is on
// their phone afterwards.
export function FightArena({
  fight,
  gameView,
  soundChoice,
}: {
  fight: FightPlayback;
  gameView: PlayerGameView;
  soundChoice: SoundChoice;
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
      soundChoice={soundChoice}
    />
  );
}
