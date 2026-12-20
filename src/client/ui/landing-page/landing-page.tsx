import type { FormEvent } from "react";
import { textLengthLimits } from "@/shared-types/matchmaking-lobby/text-length-limits";
import styles from "./landing-page.module.scss";

export function LandingPage({ onEnterLobby }: { onEnterLobby(playerName: string): void }) {
  function submitName(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("playerName") ?? "").trim();
    if (name !== "") onEnterLobby(name);
  }

  return (
    <section className={styles.landingPage}>
      <af-heading level="1">Gambit</af-heading>
      <p className={styles.tagline}>Manage fighters, place bets, and outwit rival managers.</p>
      <af-panel>
        <form className={styles.setYourNameForm} onSubmit={submitName}>
          <label>
            Your name
            <input
              name="playerName"
              type="text"
              maxLength={textLengthLimits.playerName}
              required
              autoFocus
            />
          </label>
          <button type="submit" data-emphasis="primary">
            Enter the lobby
          </button>
        </form>
      </af-panel>
    </section>
  );
}
