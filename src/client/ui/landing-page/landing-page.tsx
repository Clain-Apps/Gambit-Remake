import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { readWayToPlay, subscribeToWayToPlay } from "@/client/install-on-phone/install-prompt";
import type { AccountRequests } from "@/client/server-communications/use-server-connection";
import { RestoreProfileButton } from "@/client/ui/player-accounts/restore-profile-button";
import { GambitLogo } from "@/client/ui/pre-game-look/gambit-logo";
import { useVisibleScreenArea } from "@/client/ui/pre-game-look/use-visible-screen-area";
import type { PlayerProfile } from "@/shared-types/player-accounts/account-messages";
import { readCouldBeGameDisplay } from "./could-be-game-display";
import { InstallGambit } from "./install-gambit";
import styles from "./landing-page.module.scss";
import { NameForm } from "./name-form";
import { PassageScene } from "./passage-scene";
import { WhoIsPlaying } from "./who-is-playing";

// Outside the club. The player gives a name, and is let in to the lobby. In a browser that can
// install Gambit, they are asked to do that instead.
export function LandingPage({
  isConnected,
  onEnterLobby,
  onBecomeGameDisplay,
  accountRequests,
  deviceProfiles,
}: {
  isConnected: boolean;
  onEnterLobby(playerName: string): Promise<boolean>;
  onBecomeGameDisplay(): void;
  // Missing while the server keeps no profiles.
  accountRequests?: AccountRequests;
  // Everybody who has played on this device.
  deviceProfiles: PlayerProfile[];
}) {
  const visibleScreenArea = useVisibleScreenArea();
  const wayToPlay = useSyncExternalStore(
    subscribeToWayToPlay,
    readWayToPlay,
    () => "enter" as const,
  );
  // A browser's offer to install can come late, and must not take the form from somebody using it.
  const [hasStartedTyping, setHasStartedTyping] = useState(false);
  const [offersGameDisplay] = useState(readCouldBeGameDisplay);
  const [progress, setProgress] = useState<"waiting" | "entering" | "failed">("waiting");
  const isEntering = progress === "entering";
  // Whoever is not among those who have played here types their name.
  const [isSomeoneElse, setIsSomeoneElse] = useState(false);
  const asksWhoIsPlaying = deviceProfiles.length > 0 && !isSomeoneElse;

  // One try at a time. Once let in, this screen is replaced by the lobby.
  async function tryToEnter(playerName: string): Promise<void> {
    if (isEntering) return;
    setProgress("entering");
    const hasEntered = await onEnterLobby(playerName);
    setProgress(hasEntered ? "waiting" : "failed");
  }

  return (
    <div className={styles.landingPage} style={visibleScreenArea}>
      <PassageScene />

      <div className={styles.interface}>
        <div className={styles.setup}>
          <GambitLogo />

          <div className={styles.wayIn}>
            {wayToPlay === "enter" || hasStartedTyping ? (
              <>
                {asksWhoIsPlaying ? (
                  <WhoIsPlaying
                    profiles={deviceProfiles}
                    isEntering={isEntering}
                    onPick={(playerName) => void tryToEnter(playerName)}
                    onSomeoneElse={() => setIsSomeoneElse(true)}
                  />
                ) : (
                  <NameForm
                    isEntering={isEntering}
                    onStartTyping={() => setHasStartedTyping(true)}
                    onEnter={(playerName) => void tryToEnter(playerName)}
                  />
                )}
                {accountRequests && (
                  <RestoreProfileButton
                    accountRequests={accountRequests}
                    className={`${styles.displayButton} ${styles.wideButton} ${styles.restoreButton}`}
                    problemClassName={styles.problem}
                  />
                )}
              </>
            ) : (
              <InstallGambit wayToPlay={wayToPlay} />
            )}
          </div>

          {offersGameDisplay && (
            <>
              <p className={styles.or}>or</p>

              <button
                type="button"
                className={`${styles.displayButton} ${styles.wideButton}`}
                onClick={onBecomeGameDisplay}
              >
                This is a game display
              </button>
            </>
          )}

          <p role="status" className={styles.problem}>
            {progress === "failed" && "Gambit did not answer. Try again."}
            {progress !== "failed" && !isConnected && "Reconnecting…"}
            {isEntering && isConnected && "Entering…"}
          </p>
        </div>
      </div>

      <Link href="/dashboard" className={styles.devButton}>
        Dev
      </Link>
    </div>
  );
}
