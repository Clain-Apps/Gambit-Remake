import { FighterFace } from "@/client/ui/in-game/fighter-art/fighter-face";
import { findFighterPortrait } from "@/client/ui/in-game/fighter-art/find-fighter-portrait";
import { betSizeLabels } from "@/shared-game-rules/betting-rules";
import type { FightPlayback, PlayerGameView } from "@/shared-types/game/player-game-view";
import { describeFighter, readCommentary } from "./describe-fight";
import styles from "./fight-arena.module.scss";
import { FightScene } from "./fight-scene";
import { readFighterColour } from "./fighter-colours";
import { readFightersAt } from "./read-fight-at";
import { useFightClock } from "./use-fight-clock";

const fightCallMilliseconds = 900;

// Fight day: everybody watches the same fight at the same time, and then learns what it did to
// their money.
export function FightArena({
  fight,
  gameView,
}: {
  fight: FightPlayback;
  gameView: PlayerGameView;
}) {
  const milliseconds = useFightClock(fight);
  const { recording } = fight;
  // The server records the result once the fight has been shown.
  const isDecided = gameView.pastFights.at(-1)?.weekNumber === gameView.weekNumber;
  const shownMilliseconds = isDecided
    ? recording.durationMilliseconds
    : Math.min(milliseconds, recording.durationMilliseconds);
  const announcement = readAnnouncement(milliseconds);

  return (
    <section className={styles.fightArena} aria-label="Fight day">
      <div className={styles.screen}>
        <FightScene
          recording={recording}
          milliseconds={shownMilliseconds}
          identities={gameView.weekFighters}
        />
        {announcement !== "" && !isDecided && (
          <p key={announcement} className={styles.announcement}>
            {announcement}
          </p>
        )}
      </div>
      <p role="status" className={styles.commentary}>
        {readCommentary(recording, shownMilliseconds)}
      </p>
      {recording.fighters.length === 0 && (
        <p className={styles.commentary}>Nobody is left alive to fight.</p>
      )}
      <FighterStandings fight={fight} gameView={gameView} milliseconds={shownMilliseconds} />
      {isDecided && <MoneyResults gameView={gameView} />}
    </section>
  );
}

function readAnnouncement(milliseconds: number): string {
  if (milliseconds < 0) return String(Math.ceil(-milliseconds / 1000));
  return milliseconds < fightCallMilliseconds ? "Fight!" : "";
}

// Each fighter's shape, and who has money on them.
function FighterStandings({
  fight: { recording },
  gameView: { players, revealedBets, weekFighters },
  milliseconds,
}: {
  fight: FightPlayback;
  gameView: PlayerGameView;
  milliseconds: number;
}) {
  return (
    <ul className={styles.standings}>
      {readFightersAt(recording, milliseconds).map((fighterAtTime, index) => {
        const { fighter, stamina, energy, spirit, pose } = fighterAtTime;
        const identity = weekFighters.find(({ id }) => id === fighter.id);
        const backers = revealedBets.flatMap(({ playerId, fighterId, size }) => {
          const player = players.find(({ id }) => id === playerId);
          return fighterId === fighter.id && player
            ? [`${player.name} (${betSizeLabels[size].toLowerCase()})`]
            : [];
        });
        return (
          <li
            key={fighter.id}
            className={styles.standing}
            data-down={pose === "knocked-out" || undefined}
            style={{ color: readFighterColour(index) }}
          >
            <FighterFace
              portrait={findFighterPortrait(fighter.id, identity?.portrait)}
              spirit={spirit}
              className={styles.standingFace}
            />
            <div className={styles.standingDetails}>
              <p className={styles.standingName}>
                <strong>{fighter.name}</strong>
                <span>{describeFighter(fighterAtTime)}</span>
              </p>
              <Bar label={`${fighter.name}'s stamina`} share={stamina} />
              <Bar label={`${fighter.name}'s energy`} share={energy} isThin />
              {backers.length > 0 && (
                <p className={styles.backers}>Backed by {backers.join(", ")}</p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Bar({ label, share, isThin }: { label: string; share: number; isThin?: boolean }) {
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(share * 100)}
      className={styles.bar}
      data-thin={isThin || undefined}
    >
      <div className={styles.barFill} style={{ transform: `scaleX(${share})` }} />
    </div>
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
