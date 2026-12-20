import { expect, it } from "vitest";
import { identifyClient } from "./identify-client";

it("recognises a client who returns with the same secret key", () => {
  const clientId = identifyClient({ secretKey: "alice-key" });
  expect(clientId).toBeDefined();
  expect(identifyClient({ secretKey: "alice-key" })).toBe(clientId);
  expect(identifyClient({ secretKey: "bob-key" })).not.toBe(clientId);
});

it("does not reveal the secret key in the id", () => {
  expect(identifyClient({ secretKey: "alice-key" })).not.toContain("alice-key");
});

it("refuses a client without a secret key", () => {
  expect(identifyClient({})).toBeUndefined();
});
