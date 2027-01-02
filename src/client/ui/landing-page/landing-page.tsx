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
import { isVisitingPlayer, switchPlayer } from "@/client/server-communications/remembered-client";
import { DevLabsLink } from "./dev-labs-link";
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
  isOpenToNewPlayers,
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
  // Null until the server has said.
  isOpenToNewPlayers: boolean | null;
  // Whoever sent them the link they followed.
  inviter?: PlayerProfile;
  // What draws in somebody new.
  hook: HookName;
  // Just now, so all that is missing is their name.
  hasSeenTheGame: boolean;
  onTryTheGame(): void;
  onKnowsTheGame(): void;
}) {
  const [visiting] = useState(isVisitingPlayer);
  const current = deviceProfiles.find((profile) => profile.isCurrent);
  const choosePlayer = deviceProfiles.length > 0;
  // A stranger is offered nothing to play or watch until new players are taken again.
  const isKnownHere = choosePlayer;
  const isShut = !isKnownHere && isOpenToNewPlayers === false;
  const isUnsure = !isKnownHere && isOpenToNewPlayers === null;

  const [progress, setProgress] = useState<"waiting" | "entering" | "closed" | "failed">("waiting");
  const isEntering = progress === "entering";
  const [hasPlayedBefore, setHasPlayedBefore] = useState(false);
  const showsGameFirst =
    !choosePlayer &&
    !visiting &&
    !inviter &&
    !hasSeenTheGame &&
    !hasPlayedBefore &&
    isOpenToNewPlayers === true;
  // The name they gave, when somebody has saved a profile under it.
  const [savedName, setSavedName] = useState<string | null>(null);

  useBackStep(visiting && !current, switchPlayer);
  useBackStep(hasPlayedBefore, () => {
    setHasPlayedBefore(false);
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
    setProgress(outcome === "refused" ? "failed" : outcome === "closed" ? "closed" : "waiting");
  }

  return (
    <div className={styles.landingPage}>
      <PassageScene />

      <div className={styles.interface}>
        <div className={styles.setup}>
          <GambitLogo />

          {inviter !== undefined && !isShut && (
            <div className={styles.inviter}>
              <Portrait
                portrait={inviter.manager ?? null}
                name={inviter.name}
                className={styles.inviterFace}
              />
              <p>{inviter.name} saved you a seat.</p>
            </div>
          )}

          {showsGameFirst && (
            <div className={styles.hook}>
              <p>{hooks[hook].headline}</p>
              <p>{hooks[hook].promise}</p>
            </div>
          )}

          <div className={styles.wayIn}>
            {isShut && savedName === null && (
              <section className={styles.shut} aria-labelledby="not-open">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="5" y="10" width="14" height="11" rx="3" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
                </svg>
                <h2 id="not-open">Not open to new players yet</h2>
                <p>Gambit is for adults, and stays shut until it can check that properly.</p>
                {accountRequests && (
                  <>
                    <p>Played before? Your passkey lets you in.</p>
                    <RestoreProfileButton
                      accountRequests={accountRequests}
                      className={`${styles.mainButton} ${styles.wideButton}`}
                      problemClassName={styles.problem}
                    >
                      Sign in with a passkey
                    </RestoreProfileButton>
                  </>
                )}
              </section>
            )}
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
            {savedName === null && choosePlayer && (
              <WhoIsPlaying
                profiles={deviceProfiles}
                isEntering={isEntering}
                onPick={(playerName) => void tryToEnter(playerName)}
                onSomeoneElse={switchPlayer}
                visiting={visiting}
              />
            )}
            {savedName === null && !showsGameFirst && !choosePlayer && !isShut && !isUnsure && (
              <NameForm
                label={
                  visiting
                    ? "Play as a guest"
                    : hasSeenTheGame
                      ? "What do they call you?"
                      : "Your name"
                }
                buttonText={inviter === undefined ? "Play" : "Join"}
                isEntering={isEntering}
                onEnter={(playerName) => void tryToEnter(playerName)}
              />
            )}
            {savedName === null &&
              !choosePlayer &&
              !showsGameFirst &&
              !isShut &&
              !isUnsure &&
              !hasSeenTheGame &&
              accountRequests && (
                <RestoreProfileButton
                  accountRequests={accountRequests}
                  className={`${styles.displayButton} ${styles.wideButton} ${styles.restoreButton}`}
                  problemClassName={styles.problem}
                  suggestsInNameBox
                >
                  Sign in with a passkey
                </RestoreProfileButton>
              )}
          </div>

          {!isShut && !isUnsure && (
            <button type="button" className={styles.watch} onClick={onBecomeGameDisplay}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2" y="4" width="20" height="14" rx="2" />
                <path d="M8 21h8M12 18v3" />
              </svg>
              <span>
                Use as game display<small>Watch a game from the lobby</small>
              </span>
              <span aria-hidden="true">&rsaquo;</span>
            </button>
          )}
          <p role="status" className={styles.problem}>
            {progress === "failed" && "Gambit did not answer. Try again."}
            {progress === "closed" && "Gambit isn’t taking new players yet."}
            {progress !== "failed" && !isConnected && "Reconnecting…"}
            {isEntering && isConnected && "Entering…"}
          </p>
          <p className={styles.terms}>
            For adults, 18 and over. Gambit notes how you play so it can get better; you can switch
            that off in your profile. <Link href="/our-promise">What we keep</Link>
          </p>
        </div>
      </div>

      {!isShut && !isUnsure && <DevLabsLink />}
    </div>
  );
}
