import { expect, test } from "vitest";
import { readLabEdit } from "./read-lab-edit";

test("a number outside what the lab allows is not accepted", () => {
  const edit = { kind: "set-manager", managerId: "you", field: "money" };
  expect(readLabEdit({ ...edit, value: 50 })).toEqual({ ...edit, value: 50 });
  expect(readLabEdit({ ...edit, value: -1 })).toBeUndefined();
  expect(readLabEdit({ ...edit, value: "50" })).toBeUndefined();
});

test("a field nobody offers cannot be written", () => {
  expect(
    readLabEdit({ kind: "set-fighter", fighterId: "a", field: "isDead", value: 1 }),
  ).toBeUndefined();
});
