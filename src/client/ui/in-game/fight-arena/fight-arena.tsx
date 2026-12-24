import type { FightPlayback, PlayerGameView } from "@/shared-types/game/player-game-view";
import styles from "./fight-arena.module.scss";
import { FightShow } from "./fight-show";

// Fight day: everybody watches the same fight at the same time, and then learns what it did to
// their money.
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
      isDecided={isDecided}
    >
      {isDecided && <MoneyResults gameView={gameView} />}
    </FightShow>
  );
}

function MoneyResults({ gameView: { office, weekNumber } }: { gameView: PlayerGameView }) {
  const results = office.activity.filter(
    (entry) => entry.weekNumber === weekNumber && entry.kind === "money",
  );
  return (
    <div className={styles.moneyResults}>
      <h2>Your money</h2>
      {results.length === 0 ? (
        <p>Nothing changed. You have ${office.money}.</p>
      ) : (
        results.map((entry) => <p key={entry.id}>{entry.message}</p>)
      )}
    </div>
  );
}
