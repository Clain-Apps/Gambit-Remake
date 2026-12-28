import { ArtPlaceholder } from "@/client/ui/art-placeholder";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { ManagerResult } from "@/shared-types/game/game-results";
import type { Victory } from "@/shared-types/game/player-game-view";
import styles from "./post-game-results.module.scss";
import { victoryDescriptions } from "./victory-descriptions";

const victoryPictureNames: Record<Victory["kind"], string> = {
  wealth: "Wealth victory celebration picture",
  sinister: "Sinister victory celebration picture",
  domination: "Domination victory celebration picture",
  default: "Last manager standing celebration picture",
};

export function WinnerCelebration({
  victory,
  winner,
  weekNumber,
  onReturnToLobby,
}: {
  victory: Victory | null;
  winner: ManagerResult | undefined;
  weekNumber: number;
  onReturnToLobby(): void;
}) {
  return (
    <header className={styles.celebration}>
      <ArtPlaceholder
        name={victory === null ? "Nobody won picture" : victoryPictureNames[victory.kind]}
        className={styles.celebrationPicture}
      />
      {winner && (
        <Portrait portrait={winner.portrait} name={winner.name} className={styles.winnerPortrait} />
      )}
      <h2>{victory === null ? "Nobody won" : `${victory.playerName} wins`}</h2>
      <p>
        {victory === null ? "The game ended" : `By ${victoryDescriptions[victory.kind]}`} in week{" "}
        {weekNumber}
      </p>
      <button type="button" data-emphasis="primary" onClick={onReturnToLobby}>
        Back to the lobby
      </button>
    </header>
  );
}
