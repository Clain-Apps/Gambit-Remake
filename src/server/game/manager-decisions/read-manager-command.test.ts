import { expect, it } from "vitest";
import { readManagerCommand } from "./read-manager-command";

const order = {
  abilityName: "train-fighter",
  performerId: "jake-id",
  targetId: "seth-id",
  weeklyPay: null,
  evidenceIds: [],
};

function createCommand(decision: unknown) {
  return { requestId: "request-1", weekNumber: 1, decision };
}

it("reads a well-formed command, and drops any claim about who sent it", () => {
  const command = createCommand({ kind: "give-order", order: { ...order, managerId: "bob-id" } });
  expect(readManagerCommand({ ...command, playerId: "bob-id" })).toEqual(
    createCommand({ kind: "give-order", order }),
  );
});

it.each([
  null,
  "place-bet",
  {},
  createCommand(undefined),
  createCommand({ kind: "win-game" }),
  createCommand({ kind: "place-bet", fighterId: "seth-id", size: "huge" }),
  createCommand({ kind: "place-bet", fighterId: { id: "seth-id" }, size: "small" }),
  createCommand({ kind: "borrow-money", amount: "100" }),
  createCommand({ kind: "give-order", order: { ...order, abilityName: "toString" } }),
  createCommand({ kind: "give-order", order: { ...order, evidenceIds: "all" } }),
  { ...createCommand({ kind: "remove-bet" }), requestId: "x".repeat(65) },
])("refuses malformed input %#", (value) => {
  expect(readManagerCommand(value)).toBeUndefined();
});
