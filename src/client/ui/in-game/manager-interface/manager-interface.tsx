import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import styles from "./manager-interface.module.scss";

export function ManagerInterface({
  gameView,
  playerId,
  onSetReady,
}: {
  gameView: PlayerGameView;
  playerId: string;
  onSetReady(isReady: boolean): void;
}) {
  const { players, fighters, employees, weekFighters, managerOptionsSecondsRemaining } = gameView;

  return (
    <af-panel>
      <af-heading level="2">Manager options</af-heading>
      <p>
        Time left: <strong>{managerOptionsSecondsRemaining}</strong> seconds
      </p>
      <p>This week&rsquo;s fight: {weekFighters.map((fighter) => fighter.name).join(" vs ")}</p>

      <af-heading level="3">Players</af-heading>
      <ul className={styles.readyList}>
        {players.map((player) => (
          <li key={player.id}>
            <label className={styles.readyLabel}>
              <input
                type="checkbox"
                checked={player.isReady}
                disabled={player.id !== playerId}
                onChange={(event) => onSetReady(event.target.checked)}
              />
              {player.name} ready
            </label>
          </li>
        ))}
      </ul>

      {/* Placeholder lists: these only show that game setup created people. */}
      <p>Fighters: {fighters.map((fighter) => fighter.name).join(", ")}</p>
      <p>Employees: {employees.map((employee) => employee.name).join(", ")}</p>
    </af-panel>
  );
}
