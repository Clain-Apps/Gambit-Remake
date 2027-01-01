import Link from "next/link";
import { useState } from "react";
import type { AccountRequests } from "@/client/server-communications/use-server-connection";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { RestoreProfileButton } from "@/client/ui/player-accounts/restore-profile-button";
import { GambitLogo } from "@/client/ui/pre-game-look/gambit-logo";
import { useBackStep } from "@/client/ui/top-bar/back-step";
import type { PlayerProfile } from "@/shared-types/player-accounts/account-messages";
import { hooks, type HookName } from "@/shared-types/player-journey/hooks";
import { readCouldBeGameDisplay } from "./could-be-game-display";
import styles from "./landing-page.module.scss";
import { NameForm } from "./name-form";
import { PassageScene } from "./passage-scene";
import { WhoIsPlaying } from "./who-is-playing";

// Outside the club. Each kind of player gets their own way in: somebody new is shown the game before
// they are asked anything, somebody invited is shown who is waiting, and everybody who has played on
// this device is one press away from the lobby.
export function LandingPage({
  isConnected,
  onEnterLobby,
  onBecomeGameDisplay,
  accountRequests,
  deviceProfiles,
  inviter,
  hook,
  hasSeenTheGame,
  onTryTheGame,
  onKnowsTheGame,
}: {
  isConnected: boolean;
  onEnterLobby(playerName: string): Promise<boolean>;
  onBecomeGameDisplay(): void;
  // Missing while the server keeps no profiles.
  accountRequests?: AccountRequests;
  // Everybody who has played on this device.
  deviceProfiles: PlayerProfile[];
  // Whoever sent them the link they followed.
  inviter?: PlayerProfile;
  // What draws in somebody new.
  hook: HookName;
  // Just now, so all that is missing is their name.
  hasSeenTheGame: boolean;
  onTryTheGame(): void;
  onKnowsTheGame(): void;
}) {
  const [offersGameDisplay] = useState(readCouldBeGameDisplay);
  const [progress, setProgress] = useState<"waiting" | "entering" | "failed">("waiting");
  const isEntering = progress === "entering";
  // Whoever is not among those who have played here types their name.
  const [isSomeoneElse, setIsSomeoneElse] = useState(false);
  const asksWhoIsPlaying = deviceProfiles.length > 0 && !isSomeoneElse;
  const [hasPlayedBefore, setHasPlayedBefore] = useState(false);
  const isStranger = deviceProfiles.length === 0 && inviter === undefined;
  const showsGameFirst = isStranger && !hasSeenTheGame && !hasPlayedBefore;
  const isNewcomer = deviceProfiles.length === 0 && !hasSeenTheGame && !hasPlayedBefore;

  useBackStep(hasPlayedBefore || isSomeoneElse, () => {
    setHasPlayedBefore(false);
    setIsSomeoneElse(false);
  });

  // One try at a time. Once let in, this screen is replaced by the lobby.
  async function tryToEnter(playerName: string): Promise<void> {
    if (isEntering) return;
    setProgress("entering");
    const hasEntered = await onEnterLobby(playerName);
    setProgress(hasEntered ? "waiting" : "failed");
  }

  return (
    <div className={styles.landingPage}>
      <PassageScene />

      <div className={styles.interface}>
        <div className={styles.setup}>
          <GambitLogo />

          {inviter !== undefined && (
            <div className={styles.inviter}>
              <Portrait
                portrait={inviter.manager ?? null}
                name={inviter.name}
                className={styles.inviterFace}
              />
              <p>{inviter.name} saved you a seat.</p>
            </div>
          )}

          {isNewcomer && (
            <div className={styles.hook}>
              <p>{hooks[hook].headline}</p>
              <p>{hooks[hook].promise}</p>
            </div>
          )}

          <div className={styles.wayIn}>
            {showsGameFirst && (
              <>
                <button
                  type="button"
                  className={`${styles.mainButton} ${styles.wideButton}`}
                  onClick={onTryTheGame}
                >
                  Place your first bet
                </button>
                <button
                  type="button"
                  className={`${styles.displayButton} ${styles.wideButton} ${styles.restoreButton}`}
                  onClick={() => {
                    setHasPlayedBefore(true);
                    onKnowsTheGame();
                  }}
                >
                  I’ve played before
                </button>
              </>
            )}
            {!showsGameFirst && asksWhoIsPlaying && (
              <WhoIsPlaying
                profiles={deviceProfiles}
                isEntering={isEntering}
                onPick={(playerName) => void tryToEnter(playerName)}
                onSomeoneElse={() => setIsSomeoneElse(true)}
              />
            )}
            {!showsGameFirst && !asksWhoIsPlaying && (
              <NameForm
                label={hasSeenTheGame ? "What do they call you?" : "Your name"}
                buttonText={inviter === undefined ? "Enter" : "Sit down"}
                isEntering={isEntering}
                onEnter={(playerName) => void tryToEnter(playerName)}
              />
            )}
            {!showsGameFirst && !hasSeenTheGame && accountRequests && (
              <RestoreProfileButton
                accountRequests={accountRequests}
                className={`${styles.displayButton} ${styles.wideButton} ${styles.restoreButton}`}
                problemClassName={styles.problem}
              />
            )}
          </div>

          {offersGameDisplay && inviter === undefined && !hasSeenTheGame && (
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

          <p className={styles.recordingNote}>
            Gambit notes how you play, to get better. <Link href="/our-promise">Our promise</Link>
          </p>
        </div>
      </div>

      <Link href="/dashboard" className={styles.devButton}>
        Dev
      </Link>
    </div>
  );
}
