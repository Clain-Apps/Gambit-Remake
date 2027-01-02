import { describe, expect, it, vi } from "vitest";
import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import { fingerprintBrowserKey } from "@/server/client-communications/fingerprint-browser-key";
import type { LinkNews } from "@/shared-types/player-accounts/account-messages";
import { handleAccountMessages } from "./handle-account-messages";
import { identifyPlayer } from "./identify-player";
import { createPasskeyDeviceForTests } from "./passkey-device-for-tests";
import { createPlayerAccount } from "./player-account";
import { createPlayerRecordsForTests } from "./player-records-for-tests";
import type { PlayerRecords } from "./player-records";
import { createRecentPasskeys } from "./recent-passkeys";

const site = { origin: "https://gambit.example", domain: "gambit.example" };
const home = "203.0.113.7";
const admins = new Set<string>();
// Every page open anywhere, as the server sees them.
const openSockets = new Map<string, { handshake: { auth: object }; disconnect(): void }>();

// A person playing on a device: identified as they would be, and written down as they enter the lobby.
async function play(playerRecords: PlayerRecords, device: string, name: string, address = home) {
  const identification = await identifyPlayer(playerRecords, device, {
    playerName: name,
    hasChosenName: true,
  });
  const headers = { host: "gambit.example", "user-agent": "Mozilla (Windows NT 10.0)" };
  const account = createPlayerAccount(playerRecords, identification, device, { headers, address });
  account.rememberPlayer({ id: identification.playerId, name, chosenManager: "manager-02" });
  await account.whenRemembered();

  const handlers = new Map<string, (...details: unknown[]) => void>();
  const emit = vi.fn();
  const socket = {
    handshake: { headers },
    on: (message: string, handler: (...details: unknown[]) => void) =>
      handlers.set(message, handler),
  };
  handleAccountMessages(
    socket as unknown as ClientSocket,
    { to: () => ({ emit }), sockets: { sockets: openSockets } } as unknown as ClientSockets,
    account,
    playerRecords,
    () => {},
    () => false,
    (playerId) => admins.has(playerId),
    createRecentPasskeys(playerRecords),
  );
  function ask<Answer>(message: string, ...details: unknown[]): Promise<Answer> {
    return new Promise((resolve) => handlers.get(message)!(...details, resolve));
  }
  function tell(message: string, ...details: unknown[]): void {
    handlers.get(message)!(...details);
  }
  return { ...identification, account, ask, tell, emit };
}

async function listNames(playerRecords: PlayerRecords, device: string): Promise<string[]> {
  return (await playerRecords.listDeviceProfiles(device)).map(({ name }) => name);
}

describe("people and devices", () => {
  it("tells two people on one device apart by name", async () => {
    const records = createPlayerRecordsForTests();
    const frank = await play(records, "franks-phone", "Frank");
    const sam = await play(records, "franks-phone", "Sam");

    expect(sam.playerId).not.toBe(frank.playerId);
    await expect(listNames(records, "franks-phone")).resolves.toEqual(["Sam", "Frank"]);
  });

  it("knows a name again however it is written", async () => {
    const records = createPlayerRecordsForTests();
    const first = await play(records, "phone", "Frank");
    const again = await play(records, "phone", " fránk 😀 ");

    expect(again.playerId).toBe(first.playerId);
    await expect(first.account.isThisPlayer("FRANK")).resolves.toBe(true);
    await expect(first.account.isThisPlayer("Sam")).resolves.toBe(false);
  });

  it("forgets a player who asks for it, and nobody else on the device", async () => {
    const records = createPlayerRecordsForTests();
    await play(records, "phone", "Frank");
    const sam = await play(records, "phone", "Sam");

    await expect(sam.ask("deleteProfile", null)).resolves.toBe(true);
    await expect(listNames(records, "phone")).resolves.toEqual(["Frank"]);
  });

  it("finds who sent an invite by its code", async () => {
    const records = createPlayerRecordsForTests();
    const frank = await play(records, "phone", "Frank");
    const inviteCode = await frank.account.readInviteCode();

    await expect(records.findInviter(inviteCode!)).resolves.toMatchObject({ name: "Frank" });
    await expect(records.findInviter("nobody")).resolves.toBeUndefined();
  });

  it("asks who is playing before letting anybody in on a shared device", async () => {
    const records = createPlayerRecordsForTests();
    await play(records, "phone", "Frank");
    const alone = await identifyPlayer(records, "phone", { playerName: "Frank" });
    expect(alone.canEnter).toBe(false);
    expect(
      await identifyPlayer(records, "phone", { playerName: "Frank", resumeLobby: true }),
    ).toMatchObject({ canEnter: true });

    await play(records, "phone", "Sam");
    const shared = await identifyPlayer(records, "phone", {
      playerName: "Frank",
      resumeLobby: true,
    });
    expect(shared.canEnter).toBe(false);
    const midGame = await identifyPlayer(records, "phone", {
      playerName: "Frank",
      resumeLobby: true,
      isPlaying: () => true,
    });
    expect(midGame.canEnter).toBe(true);
  });

  it("works without a database, by the device alone", async () => {
    await expect(
      identifyPlayer(undefined, "phone", { playerName: "Sam", resumeLobby: true }),
    ).resolves.toMatchObject({
      playerId: "phone",
      profileStatus: "unavailable",
      canEnter: true,
    });
  });
});

describe("while shut to new players", () => {
  async function visit(records: PlayerRecords | undefined, device: string, playerName: string) {
    const details = { playerName, hasChosenName: true, resumeLobby: true };
    const identification = await identifyPlayer(records, device, {
      ...details,
      isOpenToNewPlayers: false,
    });
    const connection = { headers: {}, address: home };
    const account = createPlayerAccount(records, identification, device, connection, false);
    return { canResume: identification.canEnter, mayEnter: await account.mayEnterAs(playerName) };
  }

  it("lets in whoever is known on the device, and nobody else", async () => {
    const records = createPlayerRecordsForTests();
    await play(records, "phone", "Frank");

    await expect(visit(records, "phone", "frank")).resolves.toEqual({
      canResume: true,
      mayEnter: true,
    });
    const shut = { canResume: false, mayEnter: false };
    await expect(visit(records, "phone", "Somebody new")).resolves.toEqual(shut);
    await expect(visit(records, "computer", "Frank")).resolves.toEqual(shut);
  });

  it("lets nobody in when it cannot tell who is known", async () => {
    await expect(visit(undefined, "phone", "Frank")).resolves.toEqual({
      canResume: false,
      mayEnter: false,
    });
  });
});

describe("joining a second device", () => {
  async function createFrankOnTwoDevices() {
    const records = createPlayerRecordsForTests();
    const onPhone = await play(records, "phone", "Frank");
    const onComputer = await play(records, "computer", "frank", "203.0.113.90");
    return { records, onPhone, onComputer };
  }

  it("suggests the player of the same name seen on the same network", async () => {
    const { onComputer } = await createFrankOnTwoDevices();
    await expect(onComputer.ask<LinkNews>("readLinkNews")).resolves.toMatchObject({
      suggestedName: "Frank",
      isLinked: false,
    });
  });

  it("never asks the longer known player whether they are the newer one", async () => {
    const { onPhone } = await createFrankOnTwoDevices();
    await expect(onPhone.ask<LinkNews>("readLinkNews")).resolves.toMatchObject({
      suggestedName: null,
    });
  });

  it("suggests nobody from another network, or for another name", async () => {
    const records = createPlayerRecordsForTests();
    await play(records, "phone", "Frank");
    const elsewhere = await play(records, "computer", "Frank", "198.51.100.4");
    const otherName = await play(records, "tablet", "Sam");

    for (const newcomer of [elsewhere, otherName]) {
      await expect(newcomer.ask<LinkNews>("readLinkNews")).resolves.toMatchObject({
        suggestedName: null,
      });
      await expect(newcomer.ask("askToLink")).resolves.toBeNull();
    }
  });

  it("never asks to join a profile that has a passkey, which is signed in to instead", async () => {
    const records = createPlayerRecordsForTests();
    const onPhone = await play(records, "phone", "Frank");
    await records.addPasskey({
      credentialId: "frank-key",
      playerId: onPhone.playerId,
      publicKey: new Uint8Array(),
      counter: 0,
      transports: [],
    });
    const onComputer = await play(records, "computer", "frank", "203.0.113.90");

    await expect(onComputer.ask<LinkNews>("readLinkNews")).resolves.toMatchObject({
      suggestedName: null,
    });
    await expect(onComputer.ask("askToLink")).resolves.toBeNull();
  });

  it("makes the two one player once the other device says so", async () => {
    const { records, onPhone, onComputer } = await createFrankOnTwoDevices();
    const code = await onComputer.ask<string>("askToLink");
    const { request } = await onPhone.ask<LinkNews>("readLinkNews");
    expect(request).toMatchObject({ code, deviceKind: "a Windows computer" });

    onPhone.tell("answerLinkRequest", request!.id, true);
    await vi.waitFor(async () =>
      expect(await onComputer.ask<LinkNews>("readLinkNews")).toMatchObject({ isLinked: true }),
    );
    // Not while the newcomer is in a game.
    const midGame = await identifyPlayer(records, "computer", {
      playerName: "frank",
      isPlaying: () => true,
    });
    expect(midGame.playerId).toBe(onComputer.playerId);

    const joined = await identifyPlayer(records, "computer", { playerName: "frank" });
    expect(joined.playerId).toBe(onPhone.playerId);
    await expect(records.findPlayer(onPhone.playerId)).resolves.toMatchObject({
      deviceFingerprints: ["phone", "computer"],
    });
    await expect(records.findPlayer(onComputer.playerId)).resolves.toBeUndefined();
  });

  it("keeps them apart when the other device says no, and does not ask again", async () => {
    const { records, onPhone, onComputer } = await createFrankOnTwoDevices();
    await onComputer.ask("askToLink");
    const { request } = await onPhone.ask<LinkNews>("readLinkNews");
    // Nobody else can answer for them.
    onComputer.tell("answerLinkRequest", request!.id, true);
    onPhone.tell("answerLinkRequest", request!.id, false);
    await vi.waitFor(async () =>
      expect(await onPhone.ask<LinkNews>("readLinkNews")).toMatchObject({ request: null }),
    );

    const after = await identifyPlayer(records, "computer", { playerName: "frank" });
    expect(after.playerId).toBe(onComputer.playerId);
    await expect(onComputer.ask<LinkNews>("readLinkNews")).resolves.toMatchObject({
      suggestedName: null,
    });
  });
});

describe("passkeys", () => {
  async function createSavedFrank() {
    const records = createPlayerRecordsForTests();
    const onPhone = await play(records, "phone", "Frank");
    const passkey = createPasskeyDeviceForTests(site);
    const { challenge } = await onPhone.ask<{ challenge: string }>("startPasskeySetup");
    const isSaved = await onPhone.ask("finishPasskeySetup", passkey.register(challenge));
    return { records, onPhone, passkey, isSaved };
  }

  it("shows a linked device everything, and changes nothing without a touch", async () => {
    const { records, passkey, onPhone } = await createSavedFrank();
    const returning = await play(records, "phone", "Frank");
    await expect(returning.ask("readAccount", null)).resolves.toMatchObject({
      profileId: onPhone.playerId,
      deviceId: "phone",
      hasShownPasskey: false,
      keys: [{ here: true, inUse: true }],
    });
    expect(await returning.ask("startPasskeySetup")).toBeNull();
    expect(await returning.ask("removeAccountItem", "games", "")).toBe(false);
    const { challenge } = await returning.ask<{ challenge: string }>("startPasskeySignIn");
    const details = await returning.ask<{ keys: { id: string }[] }>(
      "readAccount",
      passkey.signIn(challenge),
    );
    expect(details).toMatchObject({ hasShownPasskey: true });
    expect(await returning.ask("removeAccountItem", "key", details.keys[0].id)).toBe(false);
  });

  it("keeps account details from a device that has no passkey of theirs", async () => {
    const { records } = await createSavedFrank();
    await records.linkDevice("computer", (await records.findPlayersNamed("frank"))[0].playerId);
    const onComputer = await play(records, "computer", "Frank", "198.51.100.4");

    expect(await onComputer.ask("readAccount", null)).toBeNull();
    expect(await onComputer.ask("startPasskeySetup")).toBeNull();
  });
  async function touchPasskey(
    page: Awaited<ReturnType<typeof play>>,
    passkey: ReturnType<typeof createPasskeyDeviceForTests>,
  ) {
    const { challenge } = await page.ask<{ challenge: string }>("startPasskeySignIn");
    return await page.ask<{ keys: { id: string; name: string }[]; devices: { id: string }[] }>(
      "readAccount",
      passkey.signIn(challenge),
    );
  }

  it("lets a player name their passkeys, after a touch", async () => {
    const { records, passkey } = await createSavedFrank();
    const returning = await play(records, "phone", "Frank");
    const [{ credentialId }] = await records.listPasskeys(returning.playerId);
    expect(await returning.ask("renamePasskey", credentialId, "Work laptop")).toBe(false);

    await touchPasskey(returning, passkey);
    expect(await returning.ask("renamePasskey", credentialId, "Work laptop")).toBe(true);
    await expect(returning.ask("readAccount", null)).resolves.toMatchObject({
      keys: [{ name: "Work laptop" }],
    });
  });

  it("makes a forgotten browser a stranger, even the one the profile began on", async () => {
    const { records, passkey, onPhone } = await createSavedFrank();
    await records.linkDevice("computer", onPhone.playerId);
    const onComputer = await play(records, "computer", "Frank");
    expect(await onComputer.ask("removeAccountItem", "device", "phone")).toBe(false);

    const details = await touchPasskey(onComputer, passkey);
    expect(details.devices.map(({ id }) => id).toSorted()).toEqual(["computer", "phone"]);
    // Not the one in their hand.
    expect(await onComputer.ask("removeAccountItem", "device", "computer")).toBe(false);
    expect(await onComputer.ask("removeAccountItem", "device", "phone")).toBe(true);

    await expect(listNames(records, "phone")).resolves.toEqual([]);
    const stranger = await play(records, "phone", "Frank");
    expect(stranger.playerId).not.toBe(onPhone.playerId);
    await expect(stranger.account.isThisPlayer("Frank")).resolves.toBe(true);
    await expect(stranger.ask("readAccount", null)).resolves.not.toMatchObject({
      profileId: onPhone.playerId,
    });
  });

  it("closes a page left open on a forgotten browser, and no other", async () => {
    const { records, passkey, onPhone } = await createSavedFrank();
    const soldComputer = fingerprintBrowserKey({ secretKey: "sold" })!;
    await records.linkDevice(soldComputer, onPhone.playerId);
    const sold = { handshake: { auth: { secretKey: "sold" } }, disconnect: vi.fn() };
    const other = { handshake: { auth: { secretKey: "other" } }, disconnect: vi.fn() };
    openSockets.set("sold", sold).set("other", other);

    await touchPasskey(onPhone, passkey);
    expect(await onPhone.ask("removeAccountItem", "device", soldComputer)).toBe(true);
    expect(sold.disconnect).toHaveBeenCalled();
    expect(other.disconnect).not.toHaveBeenCalled();
    openSockets.clear();
  });

  it("refuses a second platform passkey for this browser", async () => {
    const { onPhone } = await createSavedFrank();
    const { challenge } = await onPhone.ask<{ challenge: string }>("startPasskeySetup");
    expect(
      await onPhone.ask(
        "finishPasskeySetup",
        createPasskeyDeviceForTests(site).register(challenge),
      ),
    ).toBe(false);
  });
  it("removes a backup without deleting the device passkey", async () => {
    const { onPhone, records } = await createSavedFrank();
    const { challenge } = await onPhone.ask<{ challenge: string }>("startPasskeySetup");
    const backup = createPasskeyDeviceForTests(site).register(challenge);
    expect(
      await onPhone.ask("finishPasskeySetup", {
        ...backup,
        authenticatorAttachment: "cross-platform",
      }),
    ).toBe(true);
    expect(await onPhone.ask("removeAccountItem", "key", backup.id)).toBe(true);
    expect(await records.findPasskey(backup.id)).toBeUndefined();
    expect(await records.listPasskeys(onPhone.playerId)).toHaveLength(1);
  });
  it("saves a profile with a passkey", async () => {
    const { records, onPhone, isSaved } = await createSavedFrank();
    expect(isSaved).toBe(true);
    expect(onPhone.emit).toHaveBeenCalledWith("profileStatusUpdated", "saved");
    await expect(identifyPlayer(records, "phone", { playerName: "Frank" })).resolves.toMatchObject({
      profileStatus: "saved",
      canEnter: false,
    });
    await expect(
      identifyPlayer(records, "phone", { playerName: "Frank", hasChosenName: true }),
    ).resolves.toMatchObject({ playerId: onPhone.playerId, canEnter: false });
    await expect(
      identifyPlayer(records, "phone", {
        playerName: "Frank",
        hasChosenName: true,
        resumeLobby: true,
      }),
    ).resolves.toMatchObject({ playerId: onPhone.playerId, canEnter: true });
  });

  it("adds a device whose passkey signs in, taking in who they were there before", async () => {
    const { records, onPhone, passkey } = await createSavedFrank();
    await play(records, "computer", "Sam", "198.51.100.4");
    const unverified = await play(records, "computer", "Frank", "198.51.100.4");

    const { challenge } = await unverified.ask<{ challenge: string }>("startPasskeySignIn");
    await expect(
      unverified.ask("finishPasskeySignIn", passkey.signIn(challenge)),
    ).resolves.toMatchObject({ name: "Frank", manager: "manager-02" });

    await expect(listNames(records, "computer")).resolves.toEqual(["Frank", "Sam"]);
    await expect(
      identifyPlayer(records, "computer", { playerName: "Frank", hasChosenName: true }),
    ).resolves.toMatchObject({ playerId: onPhone.playerId, profileStatus: "saved" });
  });

  it("gives nobody a profile for a passkey that was not saved with it", async () => {
    const { records } = await createSavedFrank();
    const stranger = await play(records, "computer", "Sam", "198.51.100.4");
    const first = await stranger.ask<{ challenge: string }>("startPasskeySignIn");
    const other = createPasskeyDeviceForTests(site);

    await expect(
      stranger.ask("finishPasskeySignIn", other.signIn(first.challenge)),
    ).resolves.toBeNull();
    await expect(listNames(records, "computer")).resolves.toEqual(["Sam"]);
  });

  it("asks about a name only where somebody has saved it, and not on a device that knows it", async () => {
    const { records } = await createSavedFrank();
    const onComputer = await play(records, "computer", "Sam", "198.51.100.4");
    await expect(onComputer.account.isSavedElsewhere("frank ")).resolves.toBe(true);
    await expect(onComputer.account.isSavedElsewhere("Sam")).resolves.toBe(false);
    await expect(onComputer.account.isSavedElsewhere("Nobody")).resolves.toBe(false);

    // Having said no, they are a Frank of their own, and are not asked again.
    const otherFrank = await play(records, "computer", "Frank", "198.51.100.4");
    expect(otherFrank.profileStatus).toBe("unsaved");
    await expect(otherFrank.account.isSavedElsewhere("Frank")).resolves.toBe(false);
  });

  async function savePasskey(player: Awaited<ReturnType<typeof play>>) {
    const passkey = createPasskeyDeviceForTests(site);
    const { challenge } = await player.ask<{ challenge: string }>("startPasskeySetup");
    await player.ask("finishPasskeySetup", passkey.register(challenge));
    return passkey;
  }

  async function prove(
    player: Awaited<ReturnType<typeof play>>,
    passkey: ReturnType<typeof createPasskeyDeviceForTests>,
  ) {
    const { challenge } = await player.ask<{ challenge: string }>("startPasskeySignIn");
    return await player.ask("proveProfile", passkey.signIn(challenge));
  }

  it("knows one player by the passkey of any of their devices", async () => {
    const { records, onPhone, passkey } = await createSavedFrank();
    const newcomer = await play(records, "computer", "Frank", "198.51.100.4");
    const { challenge } = await newcomer.ask<{ challenge: string }>("startPasskeySignIn");
    const { unlockToken } = await newcomer.ask<{ unlockToken: string }>(
      "finishPasskeySignIn",
      passkey.signIn(challenge),
    );
    const onComputer = await play(records, "computer", "Frank", "198.51.100.4");
    expect(await onComputer.ask("readAccount", unlockToken)).not.toBeNull();
    expect(await onComputer.ask("readAccount", unlockToken)).toBeNull();
    const computerPasskey = await savePasskey(onComputer);

    const onTablet = await play(records, "tablet", "Frank", "198.51.100.5");
    const signIn = await onTablet.ask<{ challenge: string }>("startPasskeySignIn");
    await onTablet.ask("finishPasskeySignIn", computerPasskey.signIn(signIn.challenge));
    await expect(identifyPlayer(records, "tablet", { playerName: "Frank" })).resolves.toMatchObject(
      { playerId: onPhone.playerId },
    );
  });

  it("joins two saved profiles only when both passkeys are shown", async () => {
    const { records, onPhone, passkey } = await createSavedFrank();
    const onComputer = await play(records, "computer", "Frank", "198.51.100.4");
    const computerPasskey = await savePasskey(onComputer);

    await expect(prove(onComputer, passkey)).resolves.toBe("failed");
    await expect(records.findPlayer(onPhone.playerId)).resolves.toBeDefined();

    await expect(prove(onComputer, computerPasskey)).resolves.toBe("proved");
    await expect(prove(onComputer, passkey)).resolves.toBe("joined");
    await expect(identifyPlayer(records, "phone", { playerName: "Frank" })).resolves.toMatchObject({
      playerId: onComputer.playerId,
      profileStatus: "saved",
    });
  });
});

describe("an admin's profile", () => {
  it("takes no further passkey until one they have has been shown", async () => {
    const records = createPlayerRecordsForTests();
    const admin = await play(records, "computer", "Dana");
    await records.addPasskey({
      credentialId: "existing",
      playerId: admin.playerId,
      publicKey: new Uint8Array(),
      counter: 0,
      transports: [],
    });
    admins.add(admin.playerId);

    await expect(admin.ask("startPasskeySetup")).resolves.toBeNull();
    await expect(admin.ask("readProfileSummary")).resolves.toBeNull();
  });

  it("is never offered to a newcomer of the same name on the same network", async () => {
    const records = createPlayerRecordsForTests();
    const admin = await play(records, "computer", "Dana");
    admins.add(admin.playerId);
    const stranger = await play(records, "phone", "Dana");

    await expect(stranger.ask("askToLink")).resolves.toBeNull();
  });
});
