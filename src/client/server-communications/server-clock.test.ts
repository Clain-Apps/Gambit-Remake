import { expect, it } from "vitest";
import { chooseClockDifference } from "./server-clock";

it("takes the difference from the answer that came back quickest", () => {
  const difference = chooseClockDifference([
    // Slow on the way there, so it looks further ahead than it is.
    { sentAt: 0, serverTime: 5_380, answeredAt: 400 },
    { sentAt: 1000, serverTime: 6_050, answeredAt: 1100 },
  ]);
  expect(difference).toBe(5_000);
});

it("has no difference without an answer", () => {
  expect(chooseClockDifference([])).toBeNull();
});
