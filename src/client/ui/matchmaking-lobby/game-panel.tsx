import type { ReactNode, RefObject } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { GameRoster } from "@/shared-types/player";
import styles from "./game-panel.module.scss";

// One game: whose it is, who plays, and what can be done with it.
export function GamePanel({
  game,
  playerId,
  rosterHeading = "Joined players",
  gameIdsOnDisplays = [],
  headingReference,
  settings,
  children,
}: {
  game: GameRoster & { id: string };
  // Whoever is looking, when they are a player.
  playerId?: string;
  rosterHeading?: string;
  // The game that each display has joined.
  gameIdsOnDisplays?: string[];
  headingReference?: RefObject<HTMLHeadingElement | null>;
  // What the host can set before starting.
  settings?: ReactNode;
  // The buttons.
  children: ReactNode;
}) {
  const { creator, players } = game;
  const gameName = `${creator.name}’s game`;
  const numberOfDisplays = gameIdsOnDisplays.filter((gameId) => gameId === game.id).length;

  return (
    <article className={styles.gamePanel} aria-label={gameName}>
      <h2 ref={headingReference} tabIndex={-1} className={styles.gameName}>
        {gameName}
      </h2>
      <h3 className={styles.rosterHeading}>{rosterHeading}</h3>
      <ul className={styles.roster}>
        {players.map(({ id, name, chosenManager }) => (
          <li key={id}>
            {chosenManager && (
              <Portrait portrait={chosenManager} name={name} className={styles.managerFace} />
            )}
            <span className={styles.playerName}>
              {name}
              {id === playerId && id !== creator.id && " (you)"}
            </span>
            {id === creator.id && <span className={styles.hostBadge}>HOST</span>}
          </li>
        ))}
      </ul>
      <p role="status" className={styles.displays}>
        {numberOfDisplays > 0 && (
          <>
            {numberOfDisplays === 1 ? "Game display" : `${numberOfDisplays} game displays`}
            <span className={styles.displayBadge}>DISPLAY</span>
          </>
        )}
      </p>
      {settings}
      <div className={styles.actions}>{children}</div>
    </article>
  );
}
