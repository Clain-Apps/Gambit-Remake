import type { ReactNode, RefObject } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { GameMode } from "@/shared-types/game/game-mode";
import type { GameRoster } from "@/shared-types/player";
import { gameModeNames } from "./game-mode-names";
import styles from "./game-panel.module.scss";

// One game: whose it is, who plays, and what can be done with it.
export function GamePanel({
  game,
  playerId,
  rosterHeading = "Joined players",
  gameIdsOnDisplays = [],
  headingReference,
  gameMode,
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
  // Shown to whoever does not choose it, before the game starts.
  gameMode?: GameMode;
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
        {players.map(({ id, name, chosenManager, isLearning }) => (
          <li key={id}>
            {chosenManager && (
              <Portrait portrait={chosenManager} name={name} className={styles.managerFace} />
            )}
            <span className={styles.playerName}>
              {name}
              {id === playerId && id !== creator.id && " (you)"}
            </span>
            {isLearning && <span className={styles.learningBadge}>LEARNING</span>}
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
      {gameMode !== undefined && !settings && (
        <p className={styles.gameMode}>{gameModeNames[gameMode]} mode</p>
      )}
      {settings && <div className={styles.settings}>{settings}</div>}
      <div className={styles.actions}>{children}</div>
    </article>
  );
}
