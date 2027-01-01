import { describe, expect, it, vi } from "vitest";
import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import { handleAccountMessages } from "./handle-account-messages";
import { createPlayerRemembering, identifyPlayer } from "./identify-player";
import { createPasskeyDeviceForTests } from "./passkey-device-for-tests";
import { createPlayerRecordsForTests } from "./player-records-for-tests";
import type { PlayerRecords } from "./player-records";

const site = { origin: "https://gambit.example", domain: "gambit.example" };
const headers = { host: "gambit.example", "user-agent": "A phone" };

function connect(playerRecords: PlayerRecords, playerId: string, keyFingerprint = playerId) {
  const handlers = new Map<string, (...details: unknown[]) => void>();
  const emit = vi.fn();
  const socket = {
    handshake: { headers },
    on: (name: string, handler: (...details: unknown[]) => void) => handlers.set(name, handler),
  };
  handleAccountMessages(
    socket as unknown as ClientSocket,
    { to: () => ({ emit }) } as unknown as ClientSockets,
    playerId,
    keyFingerprint,
    playerRecords,
  );
  function ask<Answer>(name: string, ...details: unknown[]): Promise<Answer> {
    return new Promise((resolve) => handlers.get(name)!(...details, resolve));
  }
  return { ask, emit };
}

async function createSavedPlayer() {
  const playerRecords = createPlayerRecordsForTests();
  const remember = createPlayerRemembering(playerRecords, "old-key", { headers, address: "::1" });
  remember({ id: "old-key", name: "Alice", chosenManager: "manager-02" });
  await vi.waitFor(async () => expect(await playerRecords.findProfile("old-key")).toBeDefined());

  const device = createPasskeyDeviceForTests(site);
  const { ask, emit } = connect(playerRecords, "old-key");
  const { challenge } = await ask<{ challenge: string }>("startPasskeySetup");
  const isSaved = await ask("finishPasskeySetup", device.register(challenge));
  return { playerRecords, device, isSaved, emit };
}

describe("player accounts", () => {
  it("treats an unknown browser as a new player with nothing saved", async () => {
    await expect(identifyPlayer(createPlayerRecordsForTests(), "new-key")).resolves.toEqual({
      playerId: "new-key",
      profileStatus: "unsaved",
    });
  });

  it("offers no saved profile without a database, but still identifies the browser", async () => {
    await expect(identifyPlayer(undefined, "new-key")).resolves.toEqual({
      playerId: "new-key",
      profileStatus: "unavailable",
    });
  });

  it("saves a profile with a passkey", async () => {
    const { playerRecords, isSaved, emit } = await createSavedPlayer();
    expect(isSaved).toBe(true);
    expect(emit).toHaveBeenCalledWith("profileStatusUpdated", "saved");
    await expect(identifyPlayer(playerRecords, "old-key")).resolves.toEqual({
      playerId: "old-key",
      profileStatus: "saved",
    });
  });

  it("gives a new browser the saved profile once its passkey signs in", async () => {
    const { playerRecords, device } = await createSavedPlayer();
    const { ask } = connect(playerRecords, "new-key");
    const { challenge } = await ask<{ challenge: string }>("startPasskeySignIn");

    await expect(ask("finishPasskeySignIn", device.signIn(challenge))).resolves.toEqual({
      name: "Alice",
      manager: "manager-02",
    });
    await expect(identifyPlayer(playerRecords, "new-key")).resolves.toEqual({
      playerId: "old-key",
      profileStatus: "saved",
    });
  });

  it("gives nobody a profile for a passkey that was not saved with it", async () => {
    const { playerRecords, device } = await createSavedPlayer();
    const stranger = createPasskeyDeviceForTests(site);
    const { ask } = connect(playerRecords, "new-key");
    const first = await ask<{ challenge: string }>("startPasskeySignIn");
    await expect(ask("finishPasskeySignIn", stranger.signIn(first.challenge))).resolves.toBeNull();
    // An answer to an earlier challenge is no good either.
    await ask("startPasskeySignIn");
    await expect(ask("finishPasskeySignIn", device.signIn(first.challenge))).resolves.toBeNull();
    await expect(playerRecords.findPlayerByBrowserKey("new-key")).resolves.toBeUndefined();
  });
});
