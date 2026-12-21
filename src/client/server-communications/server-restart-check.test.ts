import { expect, it } from "vitest";
import { createServerRestartCheck } from "./server-restart-check";

it("does not refresh a page on its first connection, or when it reconnects to the same server", () => {
  const hasServerRestarted = createServerRestartCheck();
  expect(hasServerRestarted("first start")).toBe(false);
  expect(hasServerRestarted("first start")).toBe(false);
});

it("notices when the page reconnects to a server that has restarted", () => {
  const hasServerRestarted = createServerRestartCheck();
  hasServerRestarted("first start");
  expect(hasServerRestarted("second start")).toBe(true);
});
