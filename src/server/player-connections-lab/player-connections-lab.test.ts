import { describe, expect, it } from "vitest";
import type { ClientSocket } from "@/server/client-communications/client-socket";
import { createPasskeyDeviceForTests } from "@/server/player-accounts/passkey-device-for-tests";
import { checkNewPasskey } from "@/server/player-accounts/passkeys";
import { createPlayerRecordsForTests } from "@/server/player-accounts/player-records-for-tests";
import { fingerprintBrowserKey } from "@/server/client-communications/fingerprint-browser-key";
import { createRecentPasskeys } from "@/server/player-accounts/recent-passkeys";
import { buildConnectionsReport } from "./build-connections-report";
import { createConnectedPlayers } from "./connected-players";
import { handleConnectionsLabMessages } from "./handle-connections-lab-messages";

const site = { origin: "https://gambit.example", domain: "gambit.example" };

// A lab page as it is online, and a player who has saved a passkey.
async function openLab(isAdmin: boolean) {
  const records = createPlayerRecordsForTests();
  const computer = fingerprintBrowserKey({ secretKey: "franks-key" })!;
  await records.rememberPlayer("frank", computer, { name: "Frank" });
  const recentPasskeys = createRecentPasskeys(records);
  const phone = createPasskeyDeviceForTests(site);
  const saved = await checkNewPasskey(site, "setup", "frank", phone.register("setup"));
  await records.addPasskey(saved!);

  function openPage(secretKey?: string) {
    const handlers = new Map<string, (...details: unknown[]) => void>();
    const socket = {
      handshake: { headers: { host: "gambit.example" }, auth: { secretKey } },
      on: (message: string, handler: (...details: unknown[]) => void) =>
        handlers.set(message, handler),
    };
    handleConnectionsLabMessages(
      socket as unknown as ClientSocket,
      { isOpenToAll: false, isAdmin: () => isAdmin },
      records,
      createConnectedPlayers(),
      () => false,
      recentPasskeys,
    );
    function ask<Answer>(message: string, ...details: unknown[]): Promise<Answer> {
      return new Promise((resolve) => handlers.get(message)!(...details, resolve));
    }
    async function signIn() {
      const options = await ask<{ challenge: string }>("startLabSignIn");
      return await ask("finishLabSignIn", phone.signIn(options.challenge));
    }
    return { ask, signIn };
  }
  return { ...openPage("franks-key"), openPage };
}

describe("getting into the lab", () => {
  it("shows nothing to somebody who has not signed in", async () => {
    const lab = await openLab(true);

    await expect(lab.ask("readPlayerConnections")).resolves.toEqual({ status: "locked" });
  });

  it("opens for an admin's passkey", async () => {
    const lab = await openLab(true);

    await expect(lab.signIn()).resolves.toEqual({ status: "admin" });
    await expect(lab.ask("readPlayerConnections")).resolves.toMatchObject({ status: "open" });
  });

  it("stays shut to anybody else's passkey, and tells them their id", async () => {
    const lab = await openLab(false);

    await expect(lab.signIn()).resolves.toEqual({ status: "not-admin", playerId: "frank" });
    await expect(lab.ask("readPlayerConnections")).resolves.toEqual({ status: "locked" });
  });
});

describe("opening the lab again", () => {
  it("asks nothing of an admin who has just shown a passkey on that browser", async () => {
    const lab = await openLab(true);
    await lab.signIn();

    const again = lab.openPage("franks-key");
    await expect(again.ask("readPlayerConnections")).resolves.toMatchObject({ status: "open" });
    for (const other of [lab.openPage("somebody-else"), lab.openPage()]) {
      await expect(other.ask("readPlayerConnections")).resolves.toEqual({ status: "locked" });
    }
  });

  it("stays shut to a player who is no admin, however lately they showed one", async () => {
    const lab = await openLab(false);
    await lab.signIn();

    const again = lab.openPage("franks-key");
    await expect(again.ask("readPlayerConnections")).resolves.toEqual({ status: "locked" });
  });
});

describe("the connections report", () => {
  it("lists the connected before those who are away, with what is kept about each", async () => {
    const records = createPlayerRecordsForTests();
    await records.rememberPlayer("away", "old-phone", { name: "Sam" });
    await records.rememberPlayer("here", "computer", { name: "Frank" });
    const page = {
      playerId: "here",
      name: "Frank",
      deviceFingerprint: "computer",
      ipAddress: "203.0.113.7",
      connectedAt: new Date(),
    };

    const report = await buildConnectionsReport(
      records,
      [page],
      () => false,
      () => false,
    );

    expect(report.players.map(({ name, connection }) => [name, Boolean(connection)])).toEqual([
      ["Frank", true],
      ["Sam", false],
    ]);
  });

  it("still shows who is connected without a database", async () => {
    const page = {
      playerId: "here",
      deviceFingerprint: "computer",
      ipAddress: "203.0.113.7",
      connectedAt: new Date(),
    };

    const report = await buildConnectionsReport(
      undefined,
      [page],
      () => true,
      () => false,
    );

    expect(report.hasDatabase).toBe(false);
    expect(report.players[0].connection?.isInGame).toBe(true);
  });
});
