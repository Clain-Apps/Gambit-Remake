import { randomInt } from "node:crypto";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import type { LinkNews } from "@/shared-types/player-accounts/account-messages";
import { describeDeviceKind } from "./describe-device";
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
import { summarizeProfile } from "./summarize-profile";

const noNews: LinkNews = { suggestedName: null, sentCode: null, request: null, isLinked: false };

// Lets one client save their profile with a passkey, get it back with one, and join a new device to it.
export function handleAccountMessages(
  socket: ClientSocket,
  clientSockets: ClientSockets,
  account: PlayerAccount,
  playerRecords: PlayerRecords,
  onProfileSaved: () => void,
  // Whether somebody is in a running game, which would lose them if their record went.
  isPlaying: (playerId: string) => boolean,
): void {
  const { playerId, deviceFingerprint } = account;
  const site = readSite(socket.handshake.headers);
  // What the passkey has to sign. Each is good for one answer.
  let setupChallenge: string | undefined;
  let signInChallenge: string | undefined;
  // They have shown this profile's own passkey on this connection.
  let hasProvedThisProfile = false;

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

  socket.on("readProfileSummary", (onAnswer) => {
    void answer(onAnswer, null, async () => {
      await account.whenRemembered();
      const record = await playerRecords.readPlayerRecord(playerId);
      return record === undefined ? null : summarizeProfile(record, deviceFingerprint);
    });
  });

  socket.on("startPasskeySetup", (onAnswer) => {
    void answer(onAnswer, null, async () => {
      await account.whenRemembered();
      const player = await playerRecords.findPlayer(playerId);
      if (site === undefined || player === undefined) return null;
      const options = await createPasskeySetupOptions(
        site,
        playerId,
        player.name,
        await playerRecords.listPasskeys(playerId),
      );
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
      await playerRecords.addPasskey({
        ...passkey,
        createdOnFingerprint: deviceFingerprint,
        createdOnDevice: account.userAgent,
      });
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
    const challenge = takeSignInChallenge();
    void answer(onAnswer, null, async () => {
      const verifiedPlayerId = await readWhoSignedIn(challenge, response);
      return verifiedPlayerId === undefined ? null : await joinDevice(verifiedPlayerId);
    });
  });

  socket.on("proveProfile", (response, onAnswer) => {
    const challenge = takeSignInChallenge();
    void answer(onAnswer, "failed", async () => {
      const otherPlayerId = await readWhoSignedIn(challenge, response);
      if (otherPlayerId === undefined) return "failed";
      if (otherPlayerId === playerId) {
        hasProvedThisProfile = true;
        return "proved";
      }
      if (!hasProvedThisProfile || isPlaying(otherPlayerId)) return "failed";
      const player = await playerRecords.findPlayer(playerId);
      const other = await playerRecords.findPlayer(otherPlayerId);
      // Their other devices remember the name, and would not find themselves under a different one.
      if (player === undefined || other === undefined) return "failed";
      if (normalizePlayerName(player.name) !== normalizePlayerName(other.name)) return "failed";
      await playerRecords.mergePlayers(otherPlayerId, playerId);
      clientSockets.to(otherPlayerId).emit("playingElsewhere");
      return "joined";
    });
  });

  // Each is good for one answer.
  function takeSignInChallenge(): string | undefined {
    const challenge = signInChallenge;
    signInChallenge = undefined;
    return challenge;
  }

  // The player whose passkey it is, or undefined when it proves nothing.
  async function readWhoSignedIn(
    challenge: string | undefined,
    response: AuthenticationResponseJSON,
  ): Promise<string | undefined> {
    if (site === undefined || challenge === undefined) return undefined;
    const passkey = await playerRecords.findPasskey(String(response?.id));
    if (passkey === undefined) return undefined;
    const use = await checkPasskeySignIn(site, challenge, passkey, response);
    if (use === undefined) return undefined;
    await playerRecords.recordPasskeyUse(passkey.credentialId, {
      ...use,
      deviceFingerprint,
      device: account.userAgent,
    });
    return passkey.playerId;
  }

  socket.on("deleteProfile", (response, onAnswer) => {
    const challenge = takeSignInChallenge();
    void answer(onAnswer, false, async () => {
      await account.whenRemembered();
      const player = await playerRecords.findPlayer(playerId);
      if (player?.hasPasskey) {
        if (response === null) return false;
        if ((await readWhoSignedIn(challenge, response)) !== playerId) return false;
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
    await account.whenRemembered();
    const namesakes = await playerRecords.listDeviceProfiles(deviceFingerprint);
    await playerRecords.linkDevice(deviceFingerprint, verifiedPlayerId);
    const profiles = await playerRecords.listDeviceProfiles(deviceFingerprint);
    const verified = profiles.find((profile) => profile.playerId === verifiedPlayerId);
    if (verified === undefined) return null;
    for (const other of namesakes) {
      const isSameName = normalizePlayerName(other.name) === normalizePlayerName(verified.name);
      if (other.playerId === verifiedPlayerId || other.hasPasskey || !isSameName) continue;
      if (isPlaying(other.playerId)) continue;
      const player = await playerRecords.findPlayer(other.playerId);
      if (player?.deviceFingerprints.every((device) => device === deviceFingerprint)) {
        // This page is about to start again as the verified player.
        if (other.playerId === playerId) account.stopRemembering();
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
        deviceKind: describeDeviceKind(account.userAgent),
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
