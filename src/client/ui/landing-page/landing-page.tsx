import { useState, useSyncExternalStore, type FormEvent } from "react";
import { readWayToPlay, subscribeToWayToPlay } from "@/client/install-on-phone/install-prompt";
import { GamePicture } from "@/client/ui/game-picture";
import { GambitLogo } from "@/client/ui/pre-game-look/gambit-logo";
import { NeonSignButton } from "@/client/ui/pre-game-look/neon-sign-button";
import { useRain } from "@/client/ui/pre-game-look/rain/use-rain";
import { useVisibleScreenArea } from "@/client/ui/pre-game-look/use-visible-screen-area";
import { textLengthLimits } from "@/shared-types/matchmaking-lobby/text-length-limits";
import { InstallGambit } from "./install-gambit";
import { enterSignPicture, steelDoorPicture } from "./landing-page-pictures";
import styles from "./landing-page.module.scss";
import { describeStreetRain } from "./street-rain-scene";

// The street door. The player gives a name, and is let in to the lobby. In a browser that can
// install Gambit, they are asked to do that instead.
export function LandingPage({
  isConnected,
  onEnterLobby,
}: {
  isConnected: boolean;
  onEnterLobby(playerName: string): void;
}) {
  const visibleScreenArea = useVisibleScreenArea();
  const { canvasReference } = useRain(describeStreetRain);
  const wayToPlay = useSyncExternalStore(
    subscribeToWayToPlay,
    readWayToPlay,
    () => "enter" as const,
  );
  // A browser's offer to install can come late, and must not take the form from somebody using it.
  const [hasStartedTyping, setHasStartedTyping] = useState(false);

  function submitName(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!isConnected) return;
    const name = String(new FormData(event.currentTarget).get("playerName") ?? "").trim();
    if (name !== "") onEnterLobby(name);
  }

  return (
    <div className={styles.landingPage} style={visibleScreenArea}>
      <div className={styles.street} aria-hidden="true">
        <div className={styles.doorScene}>
          <GamePicture image={steelDoorPicture} className={styles.door} />
          <GamePicture image={steelDoorPicture} className={styles.reflection} />
          <canvas ref={canvasReference} className={styles.rain} />
        </div>
      </div>

      <div className={styles.interface}>
        <header className={styles.header}>
          <GambitLogo />
        </header>

        <div className={styles.wayIn}>
          {wayToPlay === "enter" || hasStartedTyping ? (
            <form className={styles.nameForm} onSubmit={submitName}>
              <label className={styles.nameBox}>
                <span className="visually-hidden">Your name</span>
                <input
                  name="playerName"
                  type="text"
                  placeholder="Your name"
                  maxLength={textLengthLimits.playerName}
                  autoComplete="nickname"
                  required
                  onChange={() => setHasStartedTyping(true)}
                />
              </label>
              <NeonSignButton
                type="submit"
                sign={enterSignPicture}
                words="Enter"
                disabled={!isConnected}
              />
              <p role="status" className={styles.message}>
                {isConnected ? "" : "Reconnecting…"}
              </p>
            </form>
          ) : (
            <InstallGambit wayToPlay={wayToPlay} />
          )}
        </div>
      </div>
    </div>
  );
}
