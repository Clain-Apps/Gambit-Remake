import type { ReactNode } from "react";
import { GamePicture } from "@/client/ui/game-picture";
import type { FighterIdentity } from "@/shared-types/game/fighter";
import type { FightPlayback } from "@/shared-types/game/player-game-view";
import { readCommentary } from "./describe-fight";
import styles from "./fight-arena.module.scss";
import { FightScene } from "./fight-scene";
import { SoundSwitch, type SoundChoice } from "./fight-sounds/sound-switch";
import { useFightSounds } from "./fight-sounds/use-fight-sounds";
import { useFightClock } from "./use-fight-clock";
import { chooseVenueForWeek } from "./venues/fight-venues";
import { venuePictures } from "./venues/venue-pictures";

const fightCallMilliseconds = 900;

// The countdown and the fight, with the same room out of focus around it. Nothing on the screen says how
// the fighters are doing: that has to show in their bodies.
export function FightShow({
  label,
  fight,
  weekNumber,
  identities,
  isDecided = false,
  soundChoice,
  children,
}: {
  label: string;
  fight: FightPlayback;
  // Decides which room it is in, and what the crowd does.
  weekNumber: number;
  identities: FighterIdentity[];
  // The result is known, so there is nothing left to play.
  isDecided?: boolean;
  // Only on somebody's own phone. The game display always plays the sounds.
  soundChoice?: SoundChoice;
  children?: ReactNode;
}) {
  const milliseconds = useFightClock(fight);
  const { recording } = fight;
  useFightSounds(recording, milliseconds, !isDecided && (soundChoice?.isSoundOn ?? true));
  const venue = chooseVenueForWeek(weekNumber);
  const isOver = isDecided || milliseconds >= recording.durationMilliseconds;
  const shownMilliseconds = isOver ? recording.durationMilliseconds : milliseconds;
  const announcement = readAnnouncement(milliseconds);

  return (
    <section className={styles.fightArena} data-look="fight" aria-label={label}>
      <GamePicture image={venuePictures[venue].room} className={styles.backdrop} />
      <div className={styles.screen}>
        <FightScene
          recording={recording}
          milliseconds={shownMilliseconds}
          venue={venue}
          crowdSeed={weekNumber}
          identities={identities}
        />
        {announcement !== "" && !isDecided && (
          <p key={announcement} className={styles.announcement}>
            {announcement}
          </p>
        )}
      </div>
      {soundChoice !== undefined && !isOver && <SoundSwitch {...soundChoice} />}
      <div className={styles.aftermath}>
        <p role="status" className={styles.result}>
          {isOver && readCommentary(recording, shownMilliseconds)}
        </p>
        {recording.fighters.length === 0 && (
          <p className={styles.result}>Nobody is left alive to fight.</p>
        )}
        {children}
      </div>
    </section>
  );
}

function readAnnouncement(milliseconds: number): string {
  if (milliseconds < 0) return String(Math.ceil(-milliseconds / 1000));
  return milliseconds < fightCallMilliseconds ? "Fight!" : "";
}
