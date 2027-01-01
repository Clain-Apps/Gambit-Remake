import { expect, it } from "vitest";
import { fingerprintBrowserKey } from "./fingerprint-browser-key";

it("gives one secret key the same fingerprint every time", () => {
  const fingerprint = fingerprintBrowserKey({ secretKey: "alice-key" });
  expect(fingerprint).toBeDefined();
  expect(fingerprintBrowserKey({ secretKey: "alice-key" })).toBe(fingerprint);
  expect(fingerprintBrowserKey({ secretKey: "bob-key" })).not.toBe(fingerprint);
});

it("does not reveal the secret key in the fingerprint", () => {
  expect(fingerprintBrowserKey({ secretKey: "alice-key" })).not.toContain("alice-key");
});

it("refuses a client without a secret key", () => {
  expect(fingerprintBrowserKey({})).toBeUndefined();
});
