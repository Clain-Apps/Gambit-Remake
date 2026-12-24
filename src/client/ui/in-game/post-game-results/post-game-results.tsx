import type { CSSProperties } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { GameResults } from "@/shared-types/game/game-results";
import type { Victory } from "@/shared-types/game/player-game-view";
import { FighterResults, ManagerResults } from "./results-tables";
import styles from "./post-game-results.module.scss";
import { victoryDescriptions } from "./victory-descriptions";

// The end of the game, with nothing hidden any more: how every manager was doing, and what every
// fighter was really made of. Phones and the game display show the same.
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
  const winner = results.managers.find(({ id }) => id === victory?.playerId);

  return (
    <section
      className={styles.results}
      aria-label="Results"
      style={{ "--manager-count": results.managers.length } as CSSProperties}
    >
      <header className={styles.outcome}>
        {winner && (
          <Portrait
            portrait={winner.portrait}
            name={winner.name}
            className={styles.winnerPortrait}
          />
        )}
        <div className={styles.outcomeWords}>
          <h2>{victory === null ? "Nobody won" : `${victory.playerName} wins`}</h2>
          <p>
            {victory === null ? "The game ended" : `By ${victoryDescriptions[victory.kind]}`} in
            week {weekNumber}
          </p>
        </div>
        <button type="button" data-emphasis="primary" onClick={onReturnToLobby}>
          Back to the lobby
        </button>
      </header>
      <ManagerResults
        managers={results.managers}
        winnerId={victory?.playerId}
        playerId={playerId}
      />
      <FighterResults results={results} hasTwoColumns={isLandscape} />
    </section>
  );
}
