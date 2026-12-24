import { expect, it } from "vitest";
import type { WeekStage } from "@/shared-types/game/player-game-view";
import { createGameDisplayView } from "./create-game-display-view";
import {
  aliceId,
  bobId,
  createTestGame,
  decide,
  giveEvidenceForTest,
  giveOrder,
  hireForTest,
  signFighterForTest,
} from "./game-for-tests";

it("shows the next fight, the job seekers, the managers and the time left", () => {
  const { gameState, alice } = createTestGame();
  gameState.managerOptionsSecondsRemaining = 61;
  alice.isReady = true;

  const view = createGameDisplayView(gameState);
  if (view.weekStage !== "manager-options") throw new Error("Expected the manager options.");
  const { nextFight, jobSeekers, managers, secondsRemaining } = view.board;
  expect(nextFight.map(({ name }) => name)).toEqual(["Robert", "Seth"]);
  expect(jobSeekers.map(({ id }) => id)).toEqual(gameState.jobSeekers.map(({ id }) => id));
  expect(managers).toEqual([
    { id: aliceId, name: "Alice", portrait: alice.portrait, isReady: true },
    { id: bobId, name: "Bob", portrait: gameState.managers[1].portrait, isReady: false },
  ]);
  expect(secondsRemaining).toBe(61);
});

// Once the game is over, nothing is a secret any more.
const stagesWithSecrets: WeekStage[] = [
  "managers-arriving",
  "new-week-setup",
  "last-week-report",
  "manager-options",
  "victory-attempt",
  "final-tournament",
  "pre-fight-news",
  "fight-day",
];

it.each(stagesWithSecrets)("holds nobody's secrets during %s", (weekStage) => {
  const { gameState, alice, bob } = createTestGame();
  hireForTest(alice, "Secretagent", "Private Agent", 3);
  giveEvidenceForTest(alice, bob);
  signFighterForTest(alice, gameState.weekFighters[1]);
  alice.money = 98_765;
  decide(gameState, alice, { kind: "place-bet", fighterId: "seth-id", size: "large" });
  decide(gameState, alice, { kind: "borrow-money", amount: 432 });
  giveOrder(gameState, alice, "research-fighter", { targetId: "robert-id" });
  expect(gameState.orders).toHaveLength(1);
  if (weekStage !== "pre-fight-news") {
    gameState.newspaperOnShow = { id: "news-1", headline: "Too early", fighter: null, reports: [] };
  }
  gameState.weekStage = weekStage;

  // Random ids can hold any digits by chance.
  const sentToDisplay = JSON.stringify(createGameDisplayView(gameState)).replaceAll(
    /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g,
    "random-id",
  );
  for (const secret of [
    "Secretagent",
    "evidence",
    "98765",
    "98,765",
    "432",
    "large",
    "bet",
    "money",
    "orders",
    "research",
    "contract",
    "weeklyPay",
    "skill",
    "strength",
    "Too early",
  ]) {
    expect(sentToDisplay).not.toContain(secret);
  }
});
