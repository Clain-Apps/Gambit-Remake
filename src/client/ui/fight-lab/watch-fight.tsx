import { useMemo, useState } from "react";
import type { FightSetup } from "@/fight-simulation/fight-state";
import { choosePortraitForStats, readPhysique } from "@/shared-game-rules/fighter-physique";
import { simulateFight } from "@/fight-simulation/simulate-fight";
import { describeFighter, readCommentary } from "@/client/ui/in-game/fight-arena/describe-fight";
import { FightScene } from "@/client/ui/in-game/fight-arena/fight-scene";
import { useSoundAfterFirstTouch } from "@/client/ui/in-game/fight-arena/fight-sounds/play-sound";
import { useFightSounds } from "@/client/ui/in-game/fight-arena/fight-sounds/use-fight-sounds";
import { readFighterAt } from "@/client/ui/in-game/fight-arena/read-fight-at";
import {
  venueLabels,
  venueNames,
  type VenueName,
} from "@/client/ui/in-game/fight-arena/venues/fight-venues";
import { FighterFace } from "@/client/ui/in-game/fighter-art/fighter-face";
import { usualLook, type DrawnAs } from "./contenders";
import styles from "./fight-lab.module.scss";
import { FighterThoughts } from "./fighter-thoughts";
import { PlaybackControls, usePlayback } from "./playback";

// Plays one fight, which can be paused, wound back and slowed down, with a look into one head.
export function WatchFight({
  setup,
  chosenLooks,
}: {
  setup: FightSetup;
  chosenLooks: Record<string, DrawnAs>;
}) {
  const { recording, decisions } = useMemo(
    () => simulateFight(setup, { keepsDecisions: true }),
    [setup],
  );
  const { durationMilliseconds, fighters } = recording;
  const playback = usePlayback(durationMilliseconds);
  const { milliseconds } = playback;
  useSoundAfterFirstTouch();
  useFightSounds(recording, milliseconds, playback.isPlaying);
  const [watchedId, setWatchedId] = useState(fighters[0]?.id);
  const identities = useMemo(
    () =>
      setup.entrants.map(({ id, name, stats }) => {
        const drawnAs = chosenLooks[id] ?? usualLook;
        const portrait = drawnAs === "best-match" ? choosePortraitForStats(stats) : drawnAs;
        return { id, name, portrait, physique: readPhysique(stats) };
      }),
    [setup, chosenLooks],
  );
  const watchedIdentity = identities.find(({ id }) => id === watchedId);
  const watched = fighters.find(({ id }) => id === watchedId);
  const watchedFighter = watched && readFighterAt(watched, milliseconds);
  const [showsPlainFigures, setShowsPlainFigures] = useState(false);
  const [venue, setVenue] = useState<VenueName>(venueNames[0]);

  return (
    <div className={styles.watch}>
      <div>
        <FightScene
          recording={recording}
          milliseconds={milliseconds}
          venue={venue}
          crowdSeed={setup.seed}
          identities={identities}
          showsPlainFigures={showsPlainFigures}
        />
        <p role="status" className={styles.commentary}>
          {readCommentary(recording, milliseconds)}
        </p>
        <PlaybackControls playback={playback} label="Time in the fight" />
        <div className={styles.conditions}>
          <button
            type="button"
            aria-pressed={showsPlainFigures}
            onClick={() => setShowsPlainFigures(!showsPlainFigures)}
          >
            Plain figures
          </button>
          {venueNames.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === venue}
              onClick={() => setVenue(name)}
            >
              {venueLabels[name]}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className={styles.conditions}>
          {fighters.map((fighter) => {
            const state = describeFighter(readFighterAt(fighter, milliseconds));
            return (
              <button
                key={fighter.id}
                type="button"
                aria-pressed={fighter.id === watchedId}
                onClick={() => setWatchedId(fighter.id)}
              >
                {fighter.name}
                {state !== "" && `: ${state}`}
              </button>
            );
          })}
        </div>
        {watchedFighter && watchedIdentity && (
          <>
            <div className={styles.faces}>
              <FighterFace portrait={watchedIdentity.portrait} spirit={watchedFighter.spirit} />
            </div>
            <FighterThoughts
              fighterAtTime={watchedFighter}
              decisions={decisions}
              milliseconds={milliseconds}
            />
          </>
        )}
      </div>
    </div>
  );
}
