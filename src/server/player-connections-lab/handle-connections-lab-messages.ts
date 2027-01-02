import type { ClientSocket } from "@/server/client-communications/client-socket";
import { fingerprintBrowserKey } from "@/server/client-communications/fingerprint-browser-key";
import { createPasskeySignInOptions, readSite } from "@/server/player-accounts/passkeys";
import type { PlayerRecords } from "@/server/player-accounts/player-records";
import type { RecentPasskeys } from "@/server/player-accounts/recent-passkeys";
import { readPasskeyOwner } from "@/server/player-accounts/read-passkey-owner";
import type { ConnectionsAnswer } from "@/shared-types/player-connections-lab/lab-messages";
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
  recentPasskeys: RecentPasskeys,
): void {
  const deviceFingerprint = fingerprintBrowserKey(socket.handshake.auth);
  const site = readSite(socket.handshake.headers);
  // What the passkey has to sign. Good for one answer.
  let challenge: string | undefined;
  // Lasts as long as the connection. Opening the page again asks again, unless it was a moment ago.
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
    const device = socket.handshake.headers["user-agent"]?.slice(0, 300);
    const usedFrom = { deviceFingerprint, device };
    void readPasskeyOwner(playerRecords, site, signed, response, usedFrom).then(
      (playerId) => {
        if (playerId === undefined) return onAnswer({ status: "failed" });
        if (deviceFingerprint !== undefined)
          recentPasskeys.note(deviceFingerprint, playerId, response.id);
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
    void readReport().then(onAnswer as (answer: ConnectionsAnswer) => void, (error: unknown) => {
      console.error("Could not report who is connected.", error);
      onAnswer({ status: "failed" });
    });
  });

  async function readReport(): Promise<ConnectionsAnswer> {
    if (!isSignedIn && !(await hasAdminJustShownPasskey())) return { status: "locked" };
    isSignedIn = true;
    const connected = connectedPlayers.list();
    return {
      status: "open",
      report: await buildConnectionsReport(playerRecords, connected, isInGame, access.isAdmin),
    };
  }

  async function hasAdminJustShownPasskey(): Promise<boolean> {
    if (deviceFingerprint === undefined) return false;
    const playerId = await recentPasskeys.findPlayerId(deviceFingerprint);
    return playerId !== undefined && access.isAdmin(playerId);
  }
}
