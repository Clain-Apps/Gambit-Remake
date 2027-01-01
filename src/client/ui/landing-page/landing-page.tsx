import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import Link from "next/link";
import { useState } from "react";
import type { AccountRequests } from "@/client/server-communications/use-server-connection";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { RestoreProfileButton } from "@/client/ui/player-accounts/restore-profile-button";
import { GambitLogo } from "@/client/ui/pre-game-look/gambit-logo";
import { useBackStep } from "@/client/ui/top-bar/back-step";
import type { EntryOutcome } from "@/shared-types/matchmaking-lobby/lobby-messages";
import type { PlayerProfile } from "@/shared-types/player-accounts/account-messages";
import { hooks, type HookName } from "@/shared-types/player-journey/hooks";
import { readCouldBeGameDisplay } from "./could-be-game-display";
import styles from "./landing-page.module.scss";
import { IsThisYou } from "./is-this-you";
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
  onEnterLobby(playerName: string, isSomeoneElse: boolean): Promise<EntryOutcome>;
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

  // The name they gave, when somebody has saved a profile under it.
  const [savedName, setSavedName] = useState<string | null>(null);

  useBackStep(hasPlayedBefore || isSomeoneElse, () => {
    setHasPlayedBefore(false);
    setIsSomeoneElse(false);
  });

  // Added last, so that it is the first to close.
  useBackStep(savedName !== null, () => setSavedName(null));

  // One try at a time. Once let in, this screen is replaced by the lobby.
  async function tryToEnter(playerName: string, isNotThem = false): Promise<void> {
    if (isEntering) return;
    setProgress("entering");
    // A browser without passkeys cannot answer the question, so it is not asked.
    const outcome = await onEnterLobby(playerName, isNotThem || !browserSupportsWebAuthn());
    if (outcome === "is-this-you") setSavedName(playerName);
    setProgress(outcome === "refused" ? "failed" : "waiting");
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
            {savedName !== null && accountRequests && (
              <IsThisYou
                playerName={savedName}
                accountRequests={accountRequests}
                isEntering={isEntering}
                onSomeoneElse={() => void tryToEnter(savedName, true)}
              />
            )}
            {savedName === null && showsGameFirst && (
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
            {savedName === null && !showsGameFirst && asksWhoIsPlaying && (
              <WhoIsPlaying
                profiles={deviceProfiles}
                isEntering={isEntering}
                onPick={(playerName) => void tryToEnter(playerName)}
                onSomeoneElse={() => setIsSomeoneElse(true)}
              />
            )}
            {savedName === null && !showsGameFirst && !asksWhoIsPlaying && (
              <NameForm
                label={hasSeenTheGame ? "What do they call you?" : "Your name"}
                buttonText={inviter === undefined ? "Enter" : "Sit down"}
                isEntering={isEntering}
                onEnter={(playerName) => void tryToEnter(playerName)}
              />
            )}
            {savedName === null && !showsGameFirst && !hasSeenTheGame && accountRequests && (
              <RestoreProfileButton
                accountRequests={accountRequests}
                className={`${styles.displayButton} ${styles.wideButton} ${styles.restoreButton}`}
                problemClassName={styles.problem}
                suggestsInNameBox
              >
                I saved my profile
              </RestoreProfileButton>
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
