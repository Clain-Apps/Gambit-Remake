import { expect, it } from "vitest";
import {
  createGamePause,
  disconnectPlayer,
  hasEverybodyLeft,
  reconnectPlayer,
  voteToDropPlayer,
} from "./disconnected-players";
import { createTestGame, giveOrder, hireForTest, signFighterForTest } from "./game-for-tests";
import { declareDefaultVictory } from "./week-loop/declare-default-victory";
import { setUpGame } from "./game-setup/set-up-game";

function createGameOfThree() {
  return setUpGame([
    { id: "alice", name: "Alice" },
    { id: "bob", name: "Bob" },
    { id: "carol", name: "Carol" },
  ]);
}

it("pauses until everybody who is missing is back", () => {
  const gameState = createGameOfThree();
  expect(createGamePause(gameState)).toBeNull();

  disconnectPlayer(gameState, "bob");
  disconnectPlayer(gameState, "carol");
  expect(createGamePause(gameState)).toEqual({
    disconnectedPlayers: [
      { id: "bob", name: "Bob" },
      { id: "carol", name: "Carol" },
    ],
    votingPlayers: [{ id: "alice", name: "Alice", votesToDrop: [] }],
  });

  reconnectPlayer(gameState, "bob");
  expect(createGamePause(gameState)?.votingPlayers.map(({ id }) => id)).toEqual(["alice", "bob"]);
  reconnectPlayer(gameState, "carol");
  expect(createGamePause(gameState)).toBeNull();
});

it("drops a player only when everybody who is left agrees", () => {
  const gameState = createGameOfThree();
  disconnectPlayer(gameState, "carol");

  voteToDropPlayer(gameState, "alice", "carol", true);
  expect(gameState.managers).toHaveLength(3);
  voteToDropPlayer(gameState, "alice", "carol", false);
  voteToDropPlayer(gameState, "bob", "carol", true);
  expect(gameState.managers).toHaveLength(3);

  voteToDropPlayer(gameState, "alice", "carol", true);
  expect(gameState.managers.map(({ id }) => id)).toEqual(["alice", "bob"]);
  expect(createGamePause(gameState)).toBeNull();
});

it("takes no vote from or against the wrong player", () => {
  const gameState = createGameOfThree();
  disconnectPlayer(gameState, "carol");
  voteToDropPlayer(gameState, "carol", "carol", true);
  voteToDropPlayer(gameState, "stranger", "carol", true);
  voteToDropPlayer(gameState, "alice", "bob", true);
  voteToDropPlayer(gameState, "bob", "alice", true);
  expect(gameState.managers).toHaveLength(3);
  expect(createGamePause(gameState)?.votingPlayers.flatMap((voter) => voter.votesToDrop)).toEqual(
    [],
  );
});

it("asks everybody again when somebody else comes or goes", () => {
  const gameState = createGameOfThree();
  disconnectPlayer(gameState, "carol");
  voteToDropPlayer(gameState, "alice", "carol", true);
  disconnectPlayer(gameState, "bob");
  expect(createGamePause(gameState)?.votingPlayers).toEqual([
    { id: "alice", name: "Alice", votesToDrop: [] },
  ]);
});

it("does not wait for somebody who has given up, and gives them no vote", () => {
  const gameState = createGameOfThree();
  gameState.managers[0].hasGivenUp = true;
  disconnectPlayer(gameState, "alice");
  expect(createGamePause(gameState)).toBeNull();

  disconnectPlayer(gameState, "bob");
  expect(hasEverybodyLeft(gameState)).toBe(false);
  disconnectPlayer(gameState, "carol");
  expect(hasEverybodyLeft(gameState)).toBe(true);
});

it("frees the staff and fighters of a dropped manager, and leaves the last one the winner", () => {
  const { gameState, alice, bob } = createTestGame();
  const [fighter] = gameState.weekFighters;
  signFighterForTest(bob, fighter);
  const employeeId = hireForTest(bob, "Tony", "Thug");
  giveOrder(gameState, bob, "do-surveillance", { targetId: alice.id });
  const agentId = hireForTest(alice, "Iris", "Private Agent");
  const moneyBefore = alice.money;
  const order = { performerId: agentId, targetId: bob.id };
  expect(giveOrder(gameState, alice, "do-surveillance", order).isAccepted).toBe(true);
  expect(alice.money).toBeLessThan(moneyBefore);

  disconnectPlayer(gameState, bob.id);
  voteToDropPlayer(gameState, alice.id, bob.id, true);

  expect(fighter).toMatchObject({ managerId: null, contract: null });
  expect(gameState.professionals.at(-1)).toMatchObject({ id: employeeId, profession: "Thug" });
  expect(gameState.orders).toEqual([]);
  expect(alice.money).toBe(moneyBefore);

  declareDefaultVictory(gameState);
  expect(gameState.victory).toMatchObject({ kind: "default", playerId: alice.id });
});
