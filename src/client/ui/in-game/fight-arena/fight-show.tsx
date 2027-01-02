import type { ReactNode } from "react";
import { GamePicture } from "@/client/ui/game-picture";
import type { FighterIdentity } from "@/shared-types/game/fighter";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import type { ManagerIdentity } from "@/shared-types/game/win-conditions";
import styles from "./fight-arena.module.scss";
import { FightCall } from "./fight-call/fight-call";
import { WinnerCall } from "./fight-call/winner-call";
import { FightScene } from "./fight-scene";
import { useFightSounds } from "./fight-sounds/use-fight-sounds";
import { useSharedClock, type SharedPlayback } from "../use-shared-clock";
import { chooseVenueForWeek } from "./venues/fight-venues";
import { venuePictures } from "./venues/venue-pictures";

// The countdown and the fight, with the same room out of focus around it. Nothing on the screen says how
// the fighters are doing: that has to show in their bodies.
export function FightShow({
  label,
  fight,
  weekNumber,
  identities,
  managers,
  isDecided = false,
  panels,
}: {
  label: string;
  fight: SharedPlayback & { recording: FightRecording };
  // Decides which room it is in, and what the crowd does.
  weekNumber: number;
  identities: FighterIdentity[];
  managers: ManagerIdentity[];
  // The result is known, so there is nothing left to play.
  isDecided?: boolean;
  // What is shown around the fight. Without any, it has the whole screen to itself.
  panels?: ReactNode;
}) {
  const milliseconds = useSharedClock(fight);
  const { recording } = fight;
  useFightSounds(recording, milliseconds, !isDecided);
  const venue = chooseVenueForWeek(weekNumber);
  const isOver = isDecided || milliseconds >= recording.durationMilliseconds;
  const shownMilliseconds = isOver ? recording.durationMilliseconds : milliseconds;
  const countdown = Math.ceil(-milliseconds / 1000);

  return (
    <section
      className={styles.fightArena}
      data-look="fight"
      data-has-panels={panels !== undefined || undefined}
      aria-label={label}
    >
      <GamePicture image={venuePictures[venue].room} className={styles.backdrop} />
      <div className={styles.screen}>
        <FightScene
          recording={recording}
          milliseconds={shownMilliseconds}
          venue={venue}
          crowdSeed={weekNumber}
          identities={identities}
          managers={managers}
        />
        {countdown > 0 && !isDecided && (
          <p key={countdown} className={styles.countdown}>
            {countdown}
          </p>
        )}
        {!isDecided && <FightCall milliseconds={milliseconds} />}
        {isOver && recording.fighters.length > 0 && <WinnerCall recording={recording} />}
      </div>
      {recording.fighters.length === 0 && (
        <p className={styles.nobodyLeft}>Nobody is left alive to fight.</p>
      )}
      {panels}
    </section>
  );
}
