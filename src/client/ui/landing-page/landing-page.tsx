import type { FormEvent } from "react";
import { GambitLogo } from "@/client/ui/gambit-logo/gambit-logo";
import { GamePicture } from "@/client/ui/game-picture";
import { textLengthLimits } from "@/shared-types/matchmaking-lobby/text-length-limits";
import { InstallButton } from "./install-button";
import { steelDoorPicture } from "./landing-page-pictures";
import styles from "./landing-page.module.scss";

// The street door. The player gives a name, and is let in to the lobby.
export function LandingPage({
  isConnected,
  onEnterLobby,
}: {
  isConnected: boolean;
  onEnterLobby(playerName: string): void;
}) {
  function submitName(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!isConnected) return;
    const name = String(new FormData(event.currentTarget).get("playerName") ?? "").trim();
    if (name !== "") onEnterLobby(name);
  }

  return (
    <section className={styles.landingPage} aria-labelledby="landing-title">
      <div className={styles.doorScene} aria-hidden="true">
        <GamePicture image={steelDoorPicture} className={styles.doorArt} />
      </div>
      <div className={styles.rain} aria-hidden="true" />

      <div className={styles.entrance}>
        <GambitLogo titleId="landing-title" />
        <p className={styles.tagline}>Manage fighters, place bets, and outwit rival managers.</p>
        <form className={styles.nameForm} onSubmit={submitName}>
          <label className={styles.nameField}>
            <span className="visually-hidden">Your name</span>
            <input
              name="playerName"
              type="text"
              placeholder="Your name"
              maxLength={textLengthLimits.playerName}
              autoComplete="nickname"
              required
              autoFocus
            />
          </label>
          <button
            type="submit"
            data-emphasis="main"
            className={styles.enterButton}
            disabled={!isConnected}
          >
            Enter
          </button>
        </form>
        <p role="status" className={styles.connection}>
          {isConnected ? "" : "Lost the connection. Reconnecting…"}
        </p>
        <InstallButton />
      </div>
    </section>
  );
}
