import { randomUUID, randomInt } from "node:crypto";
import { describeOwnPasskey, describePasskey } from "./describe-passkey";
import type { KeptPasskey } from "./player-records";

import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import type { LinkNews } from "@/shared-types/player-accounts/account-messages";
import { describeDevice, describeDeviceKind, readDeviceShape } from "./describe-device";
import { fingerprintBrowserKey } from "@/server/client-communications/fingerprint-browser-key";
import { readText } from "@/server/client-communications/read-text";
import { findLikelyMatch } from "./likely-match";
import {
  checkNewPasskey,
  createPasskeySetupOptions,
  createPasskeySignInOptions,
  readSite,
} from "./passkeys";
import type { PlayerAccount } from "./player-account";
import { normalizePlayerName } from "./player-name";
import type { PlayerRecords } from "./player-records";
import { readPasskeyOwner } from "./read-passkey-owner";
import type { RecentPasskeys } from "./recent-passkeys";
import { summarizeProfile } from "./summarize-profile";

const pendingUnlocks = new Map<string, { device: string; player: string; credential: string }>();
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
  isAdmin: (playerId: string) => boolean,
  recentPasskeys: RecentPasskeys,
): void {
  const { playerId, deviceFingerprint } = account;
  const site = readSite(socket.handshake.headers);
  // What the passkey has to sign. Each is good for one answer.
  let setupChallenge: string | undefined;
  let signInChallenge: string | undefined;
  // They have shown this profile's own passkey on this connection.
  let hasProvedThisProfile = false;

  function isHere(key: KeptPasskey) {
    return (
      key.deviceFingerprint === deviceFingerprint ||
      (key.createdOnFingerprint === deviceFingerprint &&
        (key.attachment === "platform" || (!key.attachment && key.transports.includes("internal"))))
    );
  }
  let verifiedKey: string | undefined;
  async function hasAccess() {
    if (!verifiedKey) return false;
    return (await playerRecords.findPasskey(verifiedKey))?.playerId === playerId;
  }
  socket.on("readAccount", (proof, onAnswer) => {
    const challenge = proof ? takeSignInChallenge() : undefined;
    void answer(onAnswer, null, async () => {
      await account.whenRemembered();
      if (typeof proof === "string") {
        const pending = pendingUnlocks.get(proof);
        if (pending?.device !== deviceFingerprint || pending.player !== playerId) return null;
        pendingUnlocks.delete(proof);
        verifiedKey = pending.credential;
      } else if (proof) {
        if ((await readWhoSignedIn(challenge, proof)) !== playerId) return null;
        verifiedKey = proof.id;
      }
      const keys = await playerRecords.listPasskeys(playerId);
      const hasShownPasskey = await hasAccess();
      // A device with a passkey of theirs is trusted to show everything. Changing it takes a touch.
      const keyInUse = hasShownPasskey
        ? keys.find((key) => key.credentialId === verifiedKey)
        : keys.find(isHere);
      if (keys.length && keyInUse === undefined) return null;
      return {
        profileId: playerId,
        deviceId: deviceFingerprint,
        hasShownPasskey,
        keys: keys.map((key) => ({
          ...describeOwnPasskey(key),
          here: isHere(key),
          inUse: key === keyInUse,
        })),
        devices: await listDevices(),
        data: await playerRecords.storedData(playerId),
      };
    });
  });
  async function listDevices() {
    const record = await playerRecords.readPlayerRecord(playerId);
    return (record?.devices ?? [])
      .toSorted((first, second) => second.lastUsedAt.getTime() - first.lastUsedAt.getTime())
      .map((device) => ({
        id: device.deviceFingerprint,
        name: describeDevice(device.device),
        kind: readDeviceShape(device.device),
        lastUsed: device.lastUsedAt.toISOString(),
        isThisOne: device.deviceFingerprint === deviceFingerprint,
      }));
  }
  socket.on("renamePasskey", (id, value, onAnswer) => {
    void answer(onAnswer, false, async () => {
      const name = readText(value, 40);
      if (typeof id !== "string" || name === undefined || !(await hasAccess())) return false;
      return playerRecords.renamePasskey(playerId, id, name);
    });
  });
  socket.on("removeAccountItem", (kind, id, onAnswer) => {
    void answer(onAnswer, false, async () => {
      if (typeof kind !== "string" || typeof id !== "string") return false;
      const keys = await playerRecords.listPasskeys(playerId);
      if (keys.length && !(await hasAccess())) return false;
      if (!keys.length && (kind === "key" || kind === "device")) return false;
      // The device in their hand is the one they cannot be told to forget.
      if (kind === "device" && id === deviceFingerprint) return false;
      const isRemoved = await playerRecords.removeItem(playerId, kind, id);
      if (isRemoved && kind === "device") disconnectBrowser(id);
      return isRemoved;
    });
  });
  // A page left open there would otherwise go on as them, and link itself to them again.
  function disconnectBrowser(forgottenFingerprint: string): void {
    for (const other of clientSockets.sockets.sockets.values()) {
      if (fingerprintBrowserKey(other.handshake.auth) === forgottenFingerprint)
        other.disconnect(true);
    }
  }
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
        profiles.map(({ name, manager, playerId: id }) => ({
          name,
          manager,
          isCurrent: id === playerId,
        })),
      );
    })().catch((error: unknown) => console.error("Could not list who plays here.", error));
  });

  socket.on("readProfileSummary", (onAnswer) => {
    void answer(onAnswer, null, async () => {
      await account.whenRemembered();
      if (await needsProofToAddPasskey()) return null;
      const record = await playerRecords.readPlayerRecord(playerId);
      if (record === undefined) return null;
      return summarizeProfile(record, deviceFingerprint, false);
    });
  });

  socket.on("startPasskeySetup", (onAnswer) => {
    void answer(onAnswer, null, async () => {
      await account.whenRemembered();
      const player = await playerRecords.findPlayer(playerId);
      if (site === undefined || player === undefined) return null;
      if (await needsProofToAddPasskey()) return null;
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
      if (await needsProofToAddPasskey()) return false;
      const passkey = await checkNewPasskey(site, challenge, playerId, response);
      if (passkey === undefined) return false;
      const local =
        passkey.attachment === "platform" ||
        (!passkey.attachment && passkey.transports.includes("internal"));
      if (local && (await playerRecords.listPasskeys(playerId)).some(isHere)) return false;
      await playerRecords.addPasskey({
        ...passkey,
        deviceFingerprint: local ? deviceFingerprint : undefined,
        label: describePasskey({ ...passkey, createdAt: new Date() }).madeBy,
        createdOnFingerprint: deviceFingerprint,
        createdOnDevice: account.userAgent,
      });
      verifiedKey = passkey.credentialId;
      recentPasskeys.note(deviceFingerprint, playerId, passkey.credentialId);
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
      if (!verifiedPlayerId) return null;
      const profile = await joinDevice(verifiedPlayerId);
      if (!profile) return null;
      const unlockToken = randomUUID();
      pendingUnlocks.set(unlockToken, {
        device: deviceFingerprint,
        player: verifiedPlayerId,
        credential: response.id,
      });
      setTimeout(() => pendingUnlocks.delete(unlockToken), 60000).unref();
      return { ...profile, unlockToken };
    });
  });

  socket.on("proveProfile", (response, onAnswer) => {
    const challenge = takeSignInChallenge();
    void answer(onAnswer, "failed", async () => {
      const otherPlayerId = await readWhoSignedIn(challenge, response);
      if (otherPlayerId === undefined) return "failed";
      if (otherPlayerId === playerId) {
        verifiedKey = response.id;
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

  async function readWhoSignedIn(
    challenge: string | undefined,
    response: AuthenticationResponseJSON,
  ): Promise<string | undefined> {
    if (site === undefined || challenge === undefined) return undefined;
    const usedFrom = { deviceFingerprint, device: account.userAgent };
    const ownerId = await readPasskeyOwner(playerRecords, site, challenge, response, usedFrom);
    if (ownerId !== undefined) recentPasskeys.note(deviceFingerprint, ownerId, response.id);
    return ownerId;
  }

  // Whoever borrows a trusted device must not be able to add a way in of their own, so a profile that
  // has a passkey shows one first.
  async function needsProofToAddPasskey(): Promise<boolean> {
    if (await hasAccess()) return false;
    return (await playerRecords.listPasskeys(playerId)).length > 0;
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

  // Never somebody with a passkey: a yes needs no touch, and would add this device to their profile.
  // They join a device by signing in on it with that passkey. Never an admin either.
  async function findMatchToAsk() {
    const match = await findLikelyMatch(
      playerRecords,
      playerId,
      deviceFingerprint,
      account.ipAddress,
    );
    return match && (match.hasPasskey || isAdmin(match.playerId)) ? undefined : match;
  }

  socket.on("readLinkNews", (onAnswer) => {
    void answer(onAnswer, noNews, async () => {
      await account.whenRemembered();
      const asked = await playerRecords.findLinkRequestTo(playerId);
      const sent = await playerRecords.findLinkRequestFrom(playerId);
      const match = sent === undefined ? await findMatchToAsk() : undefined;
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
      const match = await findMatchToAsk();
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
      // They may have saved their profile since they were asked, and a yes then takes their passkey.
      if (isSame === true && (await needsProofToAddPasskey())) return;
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
