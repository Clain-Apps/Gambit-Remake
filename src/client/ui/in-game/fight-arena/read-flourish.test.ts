import { expect, it } from "vitest";
import { readFlourish } from "./read-flourish";

const dodge = { pose: "dodging" as const, strike: null, poseMilliseconds: 800 };
const strike = { kind: "punch" as const, startsAt: 0, arrivesAfter: 150, lasts: 600 };

it("flips somebody who dodges skillfully once round, off the ground, and back onto their feet", () => {
  const [start, middle, end] = [0, 400, 800].map((millisecondsInPose) =>
    readFlourish({ ...dodge, isSkillful: true, millisecondsInPose })!,
  );
  expect([start.up, end.up]).toEqual([0, 0]);
  expect(middle.up).toBeGreaterThan(0.2);
  expect(middle.spin).toBeCloseTo(-180);
  expect(end.spin).toBe(-360);
});

it("is in the air when a skillful punch arrives", () => {
  const moment = { pose: "standing" as const, millisecondsInPose: 0, poseMilliseconds: 400 };
  const arriving = { ...strike, milliseconds: 150 };
  expect(
    readFlourish({ ...moment, strike: { ...arriving, isSkillful: true } })?.up,
  ).toBeGreaterThan(0.1);
  expect(readFlourish({ ...moment, strike: arriving })).toBeNull();
});

it("leaves ordinary moves as they are", () => {
  expect(readFlourish({ ...dodge, millisecondsInPose: 400 })).toBeNull();
});
