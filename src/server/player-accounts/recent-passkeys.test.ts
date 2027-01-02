import { describe, expect, it } from "vitest";
import { createPlayerRecordsForTests } from "./player-records-for-tests";
import { createRecentPasskeys } from "./recent-passkeys";

async function showPasskey() {
  const records = createPlayerRecordsForTests();
  await records.rememberPlayer("frank", "computer", { name: "Frank" });
  for (const credentialId of ["shown", "spare"]) {
    await records.addPasskey({
      credentialId,
      playerId: "frank",
      publicKey: new Uint8Array(),
      counter: 0,
      transports: [],
    });
  }
  let minutes = 0;
  const recent = createRecentPasskeys(records, () => minutes * 60 * 1000);
  recent.note("computer", "frank", "shown");
  return {
    records,
    recent,
    waitMinutes: (more: number) => {
      minutes += more;
    },
  };
}

describe("a passkey shown a moment ago", () => {
  it("counts on the next page of the same browser, for half an hour", async () => {
    const { recent, waitMinutes } = await showPasskey();
    waitMinutes(29);
    await expect(recent.findPlayerId("computer")).resolves.toBe("frank");
    await expect(recent.findPlayerId("phone")).resolves.toBeUndefined();
    waitMinutes(1);
    await expect(recent.findPlayerId("computer")).resolves.toBeUndefined();
  });

  it("stops counting once somebody else plays on the browser", async () => {
    const { recent } = await showPasskey();
    recent.keepOnlyFor("computer", "frank");
    await expect(recent.findPlayerId("computer")).resolves.toBe("frank");
    recent.keepOnlyFor("computer", "sam");
    await expect(recent.findPlayerId("computer")).resolves.toBeUndefined();
  });

  it("stops counting once the passkey is deleted", async () => {
    const { records, recent } = await showPasskey();
    await records.removeItem("frank", "key", "shown");
    await expect(recent.findPlayerId("computer")).resolves.toBeUndefined();
  });

  it("stops counting once the browser is forgotten", async () => {
    const { records, recent } = await showPasskey();
    await records.removeItem("frank", "device", "computer");
    await expect(recent.findPlayerId("computer")).resolves.toBeUndefined();
  });
});
