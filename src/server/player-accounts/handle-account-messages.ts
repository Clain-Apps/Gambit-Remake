import { randomInt } from "node:crypto";
import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import type { LinkNews } from "@/shared-types/player-accounts/account-messages";
import { findLikelyMatch } from "./likely-match";
import {
  checkNewPasskey,
  checkPasskeySignIn,
  createPasskeySetupOptions,
  createPasskeySignInOptions,
  readSite,
} from "./passkeys";
import type { PlayerAccount } from "./player-account";
import { normalizePlayerName } from "./player-name";
import type { PlayerRecords } from "./player-records";

const noNews: LinkNews = { suggestedName: null, sentCode: null, request: null, isLinked: false };

// Lets one client save their profile with a passkey, get it back with one, and join a new device to it.
export function handleAccountMessages(
  socket: ClientSocket,
  clientSockets: ClientSockets,
  account: PlayerAccount,
  playerRecords: PlayerRecords,
  onProfileSaved: () => void,
): void {
  const { playerId, deviceFingerprint } = account;
  const site = readSite(socket.handshake.headers);
  // What the passkey has to sign. Each is good for one answer.
  let setupChallenge: string | undefined;
  let signInChallenge: string | undefined;

  function tellPlayerOfNews(otherPlayerId: string): void {
    clientSockets.to(otherPlayerId).emit("linkNewsChanged");
  }

  // Whoever has just left the lobby may be handing the device on, so it hears who plays on it now.
  socket.on("leaveLobby", () => {
    void (async () => {
      await account.whenRemembered();
      const profiles = await playerRecords.listDeviceProfiles(deviceFingerprint);
      socket.emit(
        "deviceProfilesUpdated",
        profiles.map(({ name, manager }) => ({ name, manager })),
      );
    })().catch((error: unknown) => console.error("Could not list who plays here.", error));
  });

  socket.on("startPasskeySetup", (onAnswer) => {
    void answer(onAnswer, null, async () => {
      await account.whenRemembered();
      const player = await playerRecords.findPlayer(playerId);
      if (site === undefined || player === undefined) return null;
      const options = await createPasskeySetupOptions(site, playerId, player.name);
      setupChallenge = options.challenge;
      return options;
    });
  });

  socket.on("finishPasskeySetup", (response, onAnswer) => {
    const challenge = setupChallenge;
    setupChallenge = undefined;
    void answer(onAnswer, false, async () => {
      if (site === undefined || challenge === undefined) return false;
      const passkey = await checkNewPasskey(site, challenge, playerId, response);
      if (passkey === undefined) return false;
      await playerRecords.addPasskey(passkey);
      clientSockets.to(playerId).emit("profileStatusUpdated", "saved");
      onProfileSaved();
      return true;
    });
  });

  socket.on("startPasskeySignIn", (onAnswer) => {
    void answer(onAnswer, null, async () => {
      if (site === undefined) return null;
      const options = await createPasskeySignInOptions(site);
      signInChallenge = options.challenge;
      return options;
    });
  });

  socket.on("finishPasskeySignIn", (response, onAnswer) => {
    const challenge = signInChallenge;
    signInChallenge = undefined;
    void answer(onAnswer, null, async () => {
      if (site === undefined || challenge === undefined) return null;
      const passkey = await playerRecords.findPasskey(String(response?.id));
      if (passkey === undefined) return null;
      const counter = await checkPasskeySignIn(site, challenge, passkey, response);
      if (counter === undefined) return null;
      await playerRecords.updatePasskeyCounter(passkey.credentialId, counter);
      return await joinDevice(passkey.playerId);
    });
  });

  socket.on("deleteProfile", (response, onAnswer) => {
    const challenge = signInChallenge;
    signInChallenge = undefined;
    void answer(onAnswer, false, async () => {
      await account.whenRemembered();
      const player = await playerRecords.findPlayer(playerId);
      if (player?.hasPasskey) {
        if (site === undefined || challenge === undefined || response === null) return false;
        const passkey = await playerRecords.findPasskey(String(response?.id));
        if (passkey?.playerId !== playerId) return false;
        if ((await checkPasskeySignIn(site, challenge, passkey, response)) === undefined) {
          return false;
        }
      }
      // Nothing that is still on its way may bring them back.
      account.stopRemembering();
      await account.whenRemembered();
      await playerRecords.deletePlayer(playerId);
      return true;
    });
  });

  socket.on("finishIntroduction", () => {
    account
      .whenRemembered()
      .then(() => playerRecords.markIntroduced(playerId))
      .catch((error: unknown) => console.error("Could not note an introduction.", error));
  });

  // Adds this device to a player who has proved who they are. An unverified player of the same name who
  // was only ever on this device was them all along.
  async function joinDevice(verifiedPlayerId: string) {
    const namesakes = await playerRecords.listDeviceProfiles(deviceFingerprint);
    await playerRecords.linkDevice(deviceFingerprint, verifiedPlayerId);
    const profiles = await playerRecords.listDeviceProfiles(deviceFingerprint);
    const verified = profiles.find((profile) => profile.playerId === verifiedPlayerId);
    if (verified === undefined) return null;
    for (const other of namesakes) {
      const isSameName = normalizePlayerName(other.name) === normalizePlayerName(verified.name);
      if (other.playerId === verifiedPlayerId || other.hasPasskey || !isSameName) continue;
      const player = await playerRecords.findPlayer(other.playerId);
      if (player?.deviceFingerprints.every((device) => device === deviceFingerprint)) {
        await playerRecords.mergePlayers(other.playerId, verifiedPlayerId);
      }
    }
    return { name: verified.name, manager: verified.manager };
  }

  socket.on("readLinkNews", (onAnswer) => {
    void answer(onAnswer, noNews, async () => {
      await account.whenRemembered();
      const asked = await playerRecords.findLinkRequestTo(playerId);
      const sent = await playerRecords.findLinkRequestFrom(playerId);
      const match =
        sent === undefined
          ? await findLikelyMatch(playerRecords, playerId, deviceFingerprint, account.ipAddress)
          : undefined;
      return {
        suggestedName: match?.name ?? null,
        sentCode: sent !== undefined && sent.answer === undefined ? sent.code : null,
        request: asked ? { id: asked.id, code: asked.code, deviceKind: asked.deviceKind } : null,
        isLinked: sent?.answer === "same",
      };
    });
  });

  socket.on("askToLink", (onAnswer) => {
    void answer(onAnswer, null, async () => {
      if ((await playerRecords.findLinkRequestFrom(playerId)) !== undefined) return null;
      // Found again here, so that a client can never choose whom to ask.
      const match = await findLikelyMatch(
        playerRecords,
        playerId,
        deviceFingerprint,
        account.ipAddress,
      );
      if (match === undefined) return null;
      const code = String(randomInt(1000, 10000));
      await playerRecords.addLinkRequest({
        fromPlayerId: playerId,
        toPlayerId: match.playerId,
        deviceKind: describeDevice(account.userAgent),
        code,
      });
      tellPlayerOfNews(match.playerId);
      return code;
    });
  });

  socket.on("answerLinkRequest", (requestId, isSame) => {
    void (async () => {
      const request = await playerRecords.findLinkRequestTo(playerId);
      // Only the player who was asked can answer.
      if (request === undefined || request.id !== requestId) return;
      await playerRecords.answerLinkRequest(request.id, isSame === true ? "same" : "different");
      tellPlayerOfNews(request.fromPlayerId);
      tellPlayerOfNews(playerId);
    })().catch((error: unknown) => console.error("Could not answer a link request.", error));
  });
}

function describeDevice(userAgent = ""): string {
  if (/iPhone/.test(userAgent)) return "an iPhone";
  if (/iPad/.test(userAgent)) return "an iPad";
  if (/Android/.test(userAgent)) return "an Android device";
  if (/Windows/.test(userAgent)) return "a Windows computer";
  if (/Macintosh/.test(userAgent)) return "a Mac";
  return "another device";
}

// A client can send anything, so whatever goes wrong is answered as a failure.
async function answer<Answer>(
  onAnswer: unknown,
  failure: Answer,
  work: () => Promise<Answer>,
): Promise<void> {
  if (typeof onAnswer !== "function") return;
  try {
    onAnswer(await work());
  } catch (error: unknown) {
    console.error("A player account request failed.", error);
    onAnswer(failure);
  }
}
