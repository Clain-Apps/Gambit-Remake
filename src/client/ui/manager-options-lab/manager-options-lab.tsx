"use client";

import { useManagerOptionsLab } from "@/client/server-communications/use-manager-options-lab";
import { InGame } from "@/client/ui/in-game/in-game";
import { LabControlPanel } from "./lab-control-panel";
import styles from "./manager-options-lab.module.scss";

// The game's own screen on the left, and everything about the game, to change, on the right.
export function ManagerOptionsLab() {
  const { isConnected, lab, restart, setInstant, edit, setReady, sendManagerCommand } =
    useManagerOptionsLab();

  if (lab === undefined) return <p role="status">Setting up the lab…</p>;

  return (
    <div className={styles.lab}>
      <div className={styles.screen}>
        <InGame
          gameView={lab.gameView}
          isConnected={isConnected}
          onArrive={() => {}}
          onSetReady={setReady}
          onSendCommand={sendManagerCommand}
          onVoteToDropPlayer={() => {}}
          onReturnToLobby={() => restart(lab.labState.managers.length - 1)}
        />
      </div>
      <LabControlPanel
        labState={lab.labState}
        onRestart={restart}
        onSetInstant={setInstant}
        onEdit={edit}
      />
    </div>
  );
}
