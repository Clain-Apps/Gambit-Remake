import { betSizeLabels } from "@/shared-game-rules/betting-rules";
import type { FightPlayback, PlayerGameView } from "@/shared-types/game/player-game-view";
import styles from "./fight-arena.module.scss";
import { FightShow } from "./fight-show";
import { chooseVenueForWeek } from "./venues/fight-venues";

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
      venue={chooseVenueForWeek(gameView.weekNumber)}
      identities={gameView.weekFighters}
      isDecided={isDecided}
      describeSupport={(fighterId) => describeBackers(gameView, fighterId)}
    >
      {isDecided && <MoneyResults gameView={gameView} />}
    </FightShow>
  );
}

// Who has money on a fighter.
function describeBackers({ players, revealedBets }: PlayerGameView, fighterId: string): string {
  const backers = revealedBets.flatMap((bet) => {
    const player = players.find(({ id }) => id === bet.playerId);
    return bet.fighterId === fighterId && player
      ? [`${player.name} (${betSizeLabels[bet.size].toLowerCase()})`]
      : [];
  });
  return backers.length === 0 ? "" : `Backed by ${backers.join(", ")}`;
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
