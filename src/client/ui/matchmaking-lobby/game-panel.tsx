import type { ReactNode, RefObject } from "react";
import type { GameRoster } from "@/shared-types/player";
import styles from "./game-panel.module.scss";

// One game: whose it is, who plays, and what can be done with it.
export function GamePanel({
  game,
  playerId,
  rosterHeading = "Joined players",
  headingReference,
  children,
}: {
  game: GameRoster;
  // Whoever is looking, when they are a player.
  playerId?: string;
  rosterHeading?: string;
  headingReference?: RefObject<HTMLHeadingElement | null>;
  // The buttons.
  children: ReactNode;
}) {
  const { creator, players } = game;
  const gameName = `${creator.name}’s game`;

  return (
    <article className={styles.gamePanel} aria-label={gameName}>
      <h2 ref={headingReference} tabIndex={-1} className={styles.gameName}>
        {gameName}
      </h2>
      <h3 className={styles.rosterHeading}>{rosterHeading}</h3>
      <ul className={styles.roster}>
        {players.map(({ id, name }) => (
          <li key={id}>
            <span className={styles.playerName}>
              {name}
              {id === playerId && id !== creator.id && " (you)"}
            </span>
            {id === creator.id && <span className={styles.hostBadge}>HOST</span>}
          </li>
        ))}
      </ul>
      <div className={styles.actions}>{children}</div>
    </article>
  );
}
