import { describe, expect, it } from "vitest";
import { createPlayerRecordsForTests } from "@/server/player-accounts/player-records-for-tests";
import { buildConnectionsReport } from "./build-connections-report";
import { createLabPasswordCheck } from "./check-lab-password";

describe("the lab's password", () => {
  it("keeps the lab shut online when no password is set", () => {
    expect(createLabPasswordCheck(undefined, true)("anything")).toBe("closed");
  });

  it("opens only for the right password", () => {
    const check = createLabPasswordCheck("neon-fist", true);

    expect(check("")).toBe("locked");
    expect(check("neon")).toBe("locked");
    expect(check("neon-fist")).toBe("open");
  });

  it("stops listening after ten wrong guesses, even to the right one", () => {
    const check = createLabPasswordCheck("neon-fist", true);
    for (let guess = 0; guess < 10; guess += 1) check("wrong");

    expect(check("neon-fist")).toBe("locked");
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

    const report = await buildConnectionsReport(records, [page], () => false);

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

    const report = await buildConnectionsReport(undefined, [page], () => true);

    expect(report.hasDatabase).toBe(false);
    expect(report.players[0].connection?.isInGame).toBe(true);
  });
});
