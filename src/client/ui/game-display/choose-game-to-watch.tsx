import { BackButton } from "@/client/ui/back-button";
import type { GameToWatch } from "@/shared-types/game-display/display-messages";
import styles from "./game-display.module.scss";

// The only thing anybody does on a game display: say which game it shows.
export function ChooseGameToWatch({
  gamesToWatch,
  onChoose,
  onLeave,
}: {
  gamesToWatch: GameToWatch[];
  onChoose(gameId: string): void;
  onLeave(): void;
}) {
  return (
    <section className={styles.message}>
      <h1>Which game should this screen show?</h1>
      {gamesToWatch.length === 0 ? (
        <p role="status">No games yet. Create one on a phone, and it appears here.</p>
      ) : (
        <ul className={styles.games}>
          {gamesToWatch.map(({ id, playerNames, hasStarted }) => (
            <li key={id}>
              <button type="button" onClick={() => onChoose(id)}>
                <strong>{playerNames.join(", ")}</strong>
                <span>{hasStarted ? "Being played" : "In the lobby"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <BackButton onClick={onLeave} />
    </section>
  );
}
