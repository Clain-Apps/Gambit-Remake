import { useSyncExternalStore } from "react";
import { GameModePicker } from "@/client/ui/matchmaking-lobby/game-mode-picker";
import { ManagerPicker } from "@/client/ui/matchmaking-lobby/manager-picker";
import {
  readPreferredGameMode,
  setPreferredGameMode,
  subscribeToPreferredGameMode,
} from "@/client/ui/preferred-game-mode";
import { VolumeControl } from "@/client/ui/volume-control";
import type { GameMode } from "@/shared-types/game/game-mode";
import type { ManagerPortrait } from "@/shared-types/game/portrait";
import styles from "./player-settings.module.scss";

// How this player likes to play: who they are in the game, how loud it is, and how much there is to the
// games they host.
export function PlayerSettings({
  chosenManager,
  takenManagers,
  canChooseManager,
  onChooseManager,
  onChooseGameMode,
}: {
  chosenManager: ManagerPortrait | undefined;
  // Chosen by others in the same game.
  takenManagers: ManagerPortrait[];
  // Not in the middle of a game.
  canChooseManager: boolean;
  onChooseManager(manager: ManagerPortrait | null): void;
  onChooseGameMode(gameMode: GameMode): void;
}) {
  const gameMode = useSyncExternalStore(
    subscribeToPreferredGameMode,
    readPreferredGameMode,
    () => "advanced" as const,
  );

  return (
    <section className={styles.settings} aria-label="Settings">
      <h3>Settings</h3>
      <div className={styles.manager}>
        <ManagerPicker
          id="settings-manager-choices"
          chosenManager={chosenManager}
          takenManagers={takenManagers}
          isConnected={canChooseManager}
          onChooseManager={onChooseManager}
        />
      </div>
      <div className={styles.sound}>
        <VolumeControl />
      </div>
      <GameModePicker
        name="preferred-game-mode"
        chosenMode={gameMode}
        isConnected
        onChoose={(chosen) => {
          setPreferredGameMode(chosen);
          onChooseGameMode(chosen);
        }}
      />
    </section>
  );
}
