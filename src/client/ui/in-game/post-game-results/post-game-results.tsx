import { useState, type CSSProperties } from "react";
import type { GameResults } from "@/shared-types/game/game-results";
import type { Victory } from "@/shared-types/game/player-game-view";
import { FighterResults } from "./fighter-results";
import { GameStory } from "./game-story";
import { ManagerCards } from "./manager-cards";
import styles from "./post-game-results.module.scss";
import { WinnerCelebration } from "./winner-celebration";

const panels = ["Managers", "The story", "Fighters"] as const;

// The end of the game, with nothing hidden any more. A phone shows one panel at a time under the
// winner; the game display, which nobody touches, shows all three side by side.
export function PostGameResults({
  victory,
  results,
  weekNumber,
  playerId,
  isLandscape = false,
  onReturnToLobby,
}: {
  victory: Victory | null;
  results: GameResults;
  weekNumber: number;
  // Whoever is looking, when they are a player.
  playerId?: string;
  isLandscape?: boolean;
  onReturnToLobby(): void;
}) {
  const [chosenPanel, setChosenPanel] = useState<(typeof panels)[number]>("Managers");

  return (
    <section className={styles.results} aria-label="Results">
      <WinnerCelebration
        victory={victory}
        winner={results.managers.find(({ id }) => id === victory?.playerId)}
        weekNumber={weekNumber}
        onReturnToLobby={onReturnToLobby}
      />
      {!isLandscape && (
        <nav className={styles.panelChoice}>
          {panels.map((panel) => (
            <button
              key={panel}
              type="button"
              aria-pressed={panel === chosenPanel}
              onClick={() => setChosenPanel(panel)}
            >
              {panel}
            </button>
          ))}
        </nav>
      )}
      {(isLandscape || chosenPanel === "Managers") && (
        <div className={styles.panel}>
          <ManagerCards results={results} winnerId={victory?.playerId} playerId={playerId} />
        </div>
      )}
      {(isLandscape || chosenPanel === "The story") && (
        <div className={styles.panel}>
          <GameStory results={results} />
        </div>
      )}
      {(isLandscape || chosenPanel === "Fighters") && (
        <div
          className={styles.panel}
          style={{ "--manager-count": results.managers.length } as CSSProperties}
        >
          <FighterResults results={results} />
        </div>
      )}
    </section>
  );
}
