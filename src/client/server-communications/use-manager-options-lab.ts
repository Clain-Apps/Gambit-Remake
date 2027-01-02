import { useEffect, useRef, useState } from "react";
import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { LabEdit, LabState } from "@/shared-types/manager-options-lab/lab-messages";
import { connectToServer, type ServerSocket } from "./connect-to-server";
import { readBrowserKey } from "./remembered-client";

const answerTimeoutMilliseconds = 5000;

export type ManagerOptionsLabConnection = {
  isConnected: boolean;
  // Undefined until the server has set up the game.
  lab: { gameView: PlayerGameView; labState: LabState } | undefined;
  restart(opponentCount: number): void;
  setInstant(isInstant: boolean): void;
  edit(edit: LabEdit): void;
  setReady(isReady: boolean): void;
  sendManagerCommand(command: ManagerCommand): Promise<CommandAnswer>;
};

// A connection of its own, so the lab never touches the player's name or any game they are in.
export function useManagerOptionsLab(): ManagerOptionsLabConnection {
  const socketReference = useRef<ServerSocket>(null);
  const opponentCount = useRef(1);
  const [isConnected, setIsConnected] = useState(false);
  const [lab, setLab] = useState<ManagerOptionsLabConnection["lab"]>();

  useEffect(() => {
    const socket = connectToServer(
      () => ({ isManagerOptionsLab: true, secretKey: readBrowserKey() }),
      setIsConnected,
    );
    socketReference.current = socket;
    // The game ends with the connection, so every connection starts one.
    socket.on("connect", () => socket.emit("restartLab", opponentCount.current));
    socket.on("labUpdated", (gameView, labState) => setLab({ gameView, labState }));
    return () => {
      socket.disconnect();
      socketReference.current = null;
    };
  }, []);

  function restart(newOpponentCount: number): void {
    opponentCount.current = newOpponentCount;
    socketReference.current?.emit("restartLab", newOpponentCount);
  }

  async function sendManagerCommand(command: ManagerCommand): Promise<CommandAnswer> {
    try {
      const socket = socketReference.current;
      if (socket === null) throw new Error("There is no connection.");
      return await socket
        .timeout(answerTimeoutMilliseconds)
        .emitWithAck("sendManagerCommand", command);
    } catch {
      return { isAccepted: false, reason: "The server did not answer. Try again." };
    }
  }

  return {
    isConnected,
    lab,
    restart,
    setInstant: (isInstant) => socketReference.current?.emit("setLabInstant", isInstant),
    edit: (labEdit) => socketReference.current?.emit("editLabGame", labEdit),
    setReady: (isReady) => {
      if (lab === undefined) return;
      socketReference.current?.emit("setReady", isReady, lab.gameView.weekNumber);
    },
    sendManagerCommand,
  };
}
