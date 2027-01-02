import { afterEach, expect, it, vi } from "vitest";
import { isLabPassValid, issueLabPass } from "./lab-passes";

afterEach(() => vi.useRealTimers());

it("opens the labs for an hour with a pass, and never without one", () => {
  vi.useFakeTimers();
  const pass = issueLabPass();
  expect(isLabPassValid(pass)).toBe(true);
  expect(isLabPassValid(undefined)).toBe(false);
  expect(isLabPassValid("made-up")).toBe(false);

  vi.advanceTimersByTime(60 * 60 * 1000);
  expect(isLabPassValid(pass)).toBe(false);
});
