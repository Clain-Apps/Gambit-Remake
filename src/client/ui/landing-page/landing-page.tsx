"use client";

import { useState, type FormEvent } from "react";
import type { LobbyPlayer } from "@/shared-types/communications/lobby-state";
import { PreGameLobby } from "./pre-game-lobby/pre-game-lobby";
import styles from "./landing-page.module.scss";

export function LandingPage() {
  const [player, setPlayer] = useState<LobbyPlayer>();

  if (player !== undefined) return <PreGameLobby player={player} />;

  function enterLobby(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("playerName") ?? "").trim();
    if (name === "") return;
    setPlayer({ id: crypto.randomUUID(), name });
  }

  return (
    <section className={styles.landingPage}>
      <af-heading level="1">Gambit</af-heading>
      <p className={styles.tagline}>Manage fighters, place bets, and outwit rival managers.</p>
      <af-panel>
        <form className={styles.setYourNameForm} onSubmit={enterLobby}>
          <label>
            Your name
            <input name="playerName" type="text" maxLength={24} required autoFocus />
          </label>
          <button type="submit" data-emphasis="primary">
            Enter the lobby
          </button>
        </form>
      </af-panel>
    </section>
  );
}
