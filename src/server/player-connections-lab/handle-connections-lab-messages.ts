import type { ClientSocket } from "@/server/client-communications/client-socket";
import { createPasskeySignInOptions, readSite } from "@/server/player-accounts/passkeys";
import type { PlayerRecords } from "@/server/player-accounts/player-records";
import { readPasskeyOwner } from "@/server/player-accounts/read-passkey-owner";
import { buildConnectionsReport } from "./build-connections-report";
import type { ConnectedPlayers } from "./connected-players";

// Shows an admin who is connected and what is kept about everybody. It changes nothing but when their
// passkey was last used.
export function handleConnectionsLabMessages(
  socket: ClientSocket,
  access: { isOpenToAll: boolean; isAdmin(playerId: string): boolean },
  playerRecords: PlayerRecords | undefined,
  connectedPlayers: ConnectedPlayers,
  isInGame: (playerId: string) => boolean,
): void {
  const site = readSite(socket.handshake.headers);
  // What the passkey has to sign. Good for one answer.
  let challenge: string | undefined;
  // Lasts as long as the connection, so a page that is opened again asks again.
  let isSignedIn = access.isOpenToAll;

  socket.on("startLabSignIn", (onAnswer: unknown) => {
    if (typeof onAnswer !== "function") return;
    if (site === undefined || playerRecords === undefined) return onAnswer(null);
    void createPasskeySignInOptions(site).then(
      (options) => {
        challenge = options.challenge;
        onAnswer(options);
      },
      (error: unknown) => {
        console.error("Could not start a lab sign-in.", error);
        onAnswer(null);
      },
    );
  });

  socket.on("finishLabSignIn", (response, onAnswer: unknown) => {
    const signed = challenge;
    challenge = undefined;
    if (typeof onAnswer !== "function") return;
    if (site === undefined || playerRecords === undefined || signed === undefined) {
      return onAnswer({ status: "failed" });
    }
    const usedFrom = { device: socket.handshake.headers["user-agent"]?.slice(0, 300) };
    void readPasskeyOwner(playerRecords, site, signed, response, usedFrom).then(
      (playerId) => {
        if (playerId === undefined) return onAnswer({ status: "failed" });
        isSignedIn ||= access.isAdmin(playerId);
        onAnswer(
          access.isAdmin(playerId) ? { status: "admin" } : { status: "not-admin", playerId },
        );
      },
      (error: unknown) => {
        console.error("Could not check a lab sign-in.", error);
        onAnswer({ status: "failed" });
      },
    );
  });

  socket.on("readPlayerConnections", (onAnswer: unknown) => {
    if (typeof onAnswer !== "function") return;
    if (!isSignedIn) return onAnswer({ status: "locked" });
    void buildConnectionsReport(
      playerRecords,
      connectedPlayers.list(),
      isInGame,
      access.isAdmin,
    ).then(
      (report) => onAnswer({ status: "open", report }),
      (error: unknown) => {
        console.error("Could not report who is connected.", error);
        onAnswer({ status: "failed" });
      },
    );
  });
}
