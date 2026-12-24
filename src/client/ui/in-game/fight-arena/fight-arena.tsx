import type { FightPlayback, PlayerGameView } from "@/shared-types/game/player-game-view";
import { FightShow } from "./fight-show";
import type { SoundChoice } from "./fight-sounds/sound-switch";
import { MoneyResults } from "./money-results";

// Fight day: everybody watches the same fight at the same time, and then learns what it did to
// their money.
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
  const { fightMoney } = gameView.office;
  const isDecided = gameView.pastFights.at(-1)?.weekNumber === gameView.weekNumber;

  return (
    <FightShow
      label="Fight day"
      fight={fight}
      weekNumber={gameView.weekNumber}
      identities={gameView.weekFighters}
      isDecided={isDecided}
      soundChoice={soundChoice}
    >
      {isDecided && fightMoney !== null && <MoneyResults fightMoney={fightMoney} />}
    </FightShow>
  );
}
