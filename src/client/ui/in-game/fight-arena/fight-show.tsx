import type { ReactNode } from "react";
import { FighterFace } from "@/client/ui/in-game/fighter-art/fighter-face";
import { findFighterPortrait } from "@/client/ui/in-game/fighter-art/find-fighter-portrait";
import type { FighterIdentity } from "@/shared-types/game/fighter";
import type { FightPlayback } from "@/shared-types/game/player-game-view";
import { describeFighter, readCommentary } from "./describe-fight";
import styles from "./fight-arena.module.scss";
import { FightScene } from "./fight-scene";
import { readFighterColour } from "./fighter-colours";
import { readFightersAt } from "./read-fight-at";
import { useFightClock } from "./use-fight-clock";
import { chooseVenueForWeek } from "./venues/fight-venues";

const fightCallMilliseconds = 900;

// The countdown, the fight and how both fighters are doing. The week's fight and the final tournament
// add their own words to it.
export function FightShow({
  label,
  fight,
  weekNumber,
  identities,
  isDecided = false,
  describeSupport,
  children,
}: {
  label: string;
  fight: FightPlayback;
  // Decides which room it is in, and what the crowd does.
  weekNumber: number;
  identities: FighterIdentity[];
  // The result is known, so there is nothing left to play.
  isDecided?: boolean;
  // Who is behind a fighter, or nothing.
  describeSupport(fighterId: string): string;
  children?: ReactNode;
}) {
  const milliseconds = useFightClock(fight);
  const { recording } = fight;
  const shownMilliseconds = isDecided
    ? recording.durationMilliseconds
    : Math.min(milliseconds, recording.durationMilliseconds);
  const announcement = readAnnouncement(milliseconds);

  return (
    <section className={styles.fightArena} aria-label={label}>
      <div className={styles.screen}>
        <FightScene
          recording={recording}
          milliseconds={shownMilliseconds}
          venue={chooseVenueForWeek(weekNumber)}
          crowdSeed={weekNumber}
          identities={identities}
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
      <ul className={styles.standings}>
        {readFightersAt(recording, shownMilliseconds).map((fighterAtTime, index) => {
          const { fighter, stamina, energy, spirit, pose } = fighterAtTime;
          const identity = identities.find(({ id }) => id === fighter.id);
          const support = describeSupport(fighter.id);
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
                {support !== "" && <p className={styles.backers}>{support}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      {children}
    </section>
  );
}

function readAnnouncement(milliseconds: number): string {
  if (milliseconds < 0) return String(Math.ceil(-milliseconds / 1000));
  return milliseconds < fightCallMilliseconds ? "Fight!" : "";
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
