import type { ClientSocket } from "@/server/client-communications/client-socket";
import type { PlayerRecords } from "@/server/player-accounts/player-records";
import { buildConnectionsReport } from "./build-connections-report";
import type { LabAccess } from "./check-lab-password";
import type { ConnectedPlayers } from "./connected-players";

// Shows the lab who is connected and what is kept about everybody. It changes nothing.
export function handleConnectionsLabMessages(
  socket: ClientSocket,
  checkPassword: (guess: unknown) => LabAccess,
  playerRecords: PlayerRecords | undefined,
  connectedPlayers: ConnectedPlayers,
  isInGame: (playerId: string) => boolean,
): void {
  socket.on("readPlayerConnections", (password: unknown, onAnswer: unknown) => {
    if (typeof onAnswer !== "function") return;
    const access = checkPassword(password);
    if (access !== "open") return onAnswer({ status: access });
    void buildConnectionsReport(playerRecords, connectedPlayers.list(), isInGame).then(
      (report) => onAnswer({ status: "open", report }),
      (error: unknown) => {
        console.error("Could not report who is connected.", error);
        onAnswer({ status: "failed" });
      },
    );
  });
}
