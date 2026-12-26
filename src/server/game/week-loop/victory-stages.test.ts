import { describe, expect, it, vi } from "vitest";
import { cinematicSeconds } from "@/shared-game-rules/cinematic-lengths";
import { createPlayerGameView } from "../create-player-game-view";
import {
  aliceId,
  bobId,
  createTestGame,
  giveOrder,
  hireForTest,
  signFighterForTest,
  type TestGame,
} from "../game-for-tests";
import type { Fighter, GameState } from "../game-state";
import { resolveOrdersBeforeFight } from "./resolve-orders-stages";
import { runFinalTournamentStage } from "./run-final-tournament-stage";
import { runVictoryAttemptsStage } from "./run-victory-attempts-stage";
import { weekStages } from "./week-stages";

function createStageTools() {
  return { wait: vi.fn(async () => {}), announceGameState: vi.fn() };
}

function createLateGame(): TestGame {
  const game = createTestGame();
  game.gameState.weekNumber = 12;
  game.alice.money = 20_000;
  game.bob.money = 20_000;
  return game;
}

// Plays the first and the last of the weeks between ordering an attempt and its outcome.
function announceAndDecide(gameState: GameState): void {
  resolveOrdersBeforeFight(gameState);
  expect(gameState.victoryAttempts).toEqual([]);
  expect(gameState.preFightNews[0]).toMatchObject({ event: "victory-attempt-announced" });
  gameState.preFightNews = [];
  gameState.weekNumber += 3;
  resolveOrdersBeforeFight(gameState);
}

function signEight(game: TestGame): Fighter[] {
  const fighters = game.gameState.fighters.slice(0, 8);
  for (const [index, fighter] of fighters.entries()) {
    signFighterForTest(index % 2 === 0 ? game.alice : game.bob, fighter);
    // The first has the best record.
    Object.assign(fighter, { numberOfFights: 10, numberOfWins: 9 - index });
  }
  return fighters;
}

it("runs the victory stages between the manager options and the news", () => {
  const names = weekStages.map(({ name }) => name);
  const start = names.indexOf("resolveOrdersBeforeFight");
  expect(names.slice(start, start + 4)).toEqual([
    "resolveOrdersBeforeFight",
    "runVictoryAttemptsStage",
    "runFinalTournamentStage",
    "runPreFightNewsStage",
  ]);
});

describe("an attempt to win", () => {
  it("is watched by everybody before it ends the game", async () => {
    const { gameState, alice } = createLateGame();
    hireForTest(alice, "Hugh", "Hitman");
    giveOrder(gameState, alice, "sinister-victory");
    announceAndDecide(gameState);
    const stageTools = createStageTools();
    stageTools.wait.mockImplementationOnce(async () => {
      for (const playerId of [aliceId, bobId]) {
        const view = createPlayerGameView(gameState, playerId);
        expect(view.weekStage).toBe("victory-attempt");
        expect(view.victoryAttempt).toMatchObject({
          kind: "sinister",
          caller: { name: "Alice" },
          rivals: [{ name: "Bob" }],
          isSuccessful: true,
        });
        // Who works for whom stays secret.
        expect(JSON.stringify(view.victoryAttempt)).not.toContain("Hugh");
        expect(view.victory).toBeNull();
      }
    });
    await runVictoryAttemptsStage(gameState, stageTools);
    expect(stageTools.wait).toHaveBeenCalledExactlyOnceWith(cinematicSeconds.sinister);
    expect(gameState.victory).toMatchObject({ kind: "sinister", playerId: aliceId });
  });

  it("makes the news when it fails, and the week goes on", async () => {
    const { gameState, alice, bob } = createLateGame();
    hireForTest(alice, "Larry", "Lawyer", 1);
    hireForTest(bob, "Leo", "Lawyer", 3);
    giveOrder(gameState, alice, "wealth-victory");
    announceAndDecide(gameState);
    expect(gameState.preFightNews).toEqual([]);
    await runVictoryAttemptsStage(gameState, createStageTools());
    expect(gameState.victory).toBeNull();
    expect(gameState.preFightNews[0]).toMatchObject({ headline: "Alice's bid for power fails!" });
  });

  it("takes no time in a week without one", async () => {
    const { gameState } = createLateGame();
    const stageTools = createStageTools();
    await runVictoryAttemptsStage(gameState, stageTools);
    await runFinalTournamentStage(gameState, stageTools);
    expect(stageTools.wait).not.toHaveBeenCalled();
    expect(gameState.weekStage).toBe("manager-options");
  });
});

describe("the final tournament", () => {
  async function playTournament(game: TestGame, onAnnounce?: (gameState: GameState) => void) {
    giveOrder(game.gameState, game.alice, "domination-victory");
    announceAndDecide(game.gameState);
    const stageTools = createStageTools();
    stageTools.announceGameState.mockImplementation(() => onAnnounce?.(game.gameState));
    await runFinalTournamentStage(game.gameState, stageTools);
    return stageTools;
  }

  it("is seven fights, and whoever manages the champion wins the game", async () => {
    const game = createLateGame();
    const names = signEight(game).map(({ name }) => name);
    const moments: string[] = [];
    await playTournament(game, (gameState) => {
      const { finalTournament } = createPlayerGameView(gameState, bobId);
      moments.push(finalTournament!.moment);
      // The result of a fight is not on the board while it is being fought.
      const { matches, currentMatchIndex } = finalTournament!;
      if (finalTournament!.moment === "fight") {
        expect(matches[currentMatchIndex].winnerId).toBeNull();
        expect(finalTournament!.fight?.recording.winnerId).not.toBeNull();
      }
    });

    expect(moments).toEqual([
      "opening",
      ...Array.from({ length: 7 }, () => ["bracket", "fight"]).flat(),
      "champion",
    ]);
    const { matches } = game.gameState.finalTournament!;
    expect(matches.slice(0, 4).map(({ fighters }) => fighters.map((one) => one?.name))).toEqual([
      [names[7], names[3]],
      [names[5], names[1]],
      [names[6], names[2]],
      [names[4], names[0]],
    ]);
    const champion = matches[6].fighters.find((fighter) => fighter?.id === matches[6].winnerId);
    expect(game.gameState.victory).toMatchObject({
      kind: "domination",
      playerId: champion?.manager.id,
    });
  });

  it("lets a fighter through when the others have died since it was ordered", async () => {
    const game = createLateGame();
    const [best, , , , , , , last] = signEight(game);
    giveOrder(game.gameState, game.alice, "domination-victory");
    for (const fighter of game.gameState.fighters) {
      fighter.isDead = fighter !== best && fighter !== last;
    }
    const stageTools = createStageTools();
    announceAndDecide(game.gameState);
    await runFinalTournamentStage(game.gameState, stageTools);
    expect(
      game.gameState.finalTournament?.matches.filter(({ fighters }) =>
        fighters.every((fighter) => fighter !== null),
      ),
    ).toHaveLength(1);
    expect(game.gameState.victory?.kind).toBe("domination");
  });

  it("is called off, and paid back, when nobody is left to fight", async () => {
    const game = createLateGame();
    signEight(game);
    giveOrder(game.gameState, game.alice, "domination-victory");
    expect(game.alice.money).toBe(16_000);
    for (const fighter of game.gameState.fighters) fighter.isDead = true;
    announceAndDecide(game.gameState);
    await runFinalTournamentStage(game.gameState, createStageTools());
    expect(game.gameState.victory).toBeNull();
    expect(game.alice.money).toBe(20_000);
    expect(game.gameState.preFightNews[0]).toMatchObject({
      headline: "Final tournament called off!",
    });
  });

  it("does not start when somebody has already won outright", async () => {
    const game = createLateGame();
    signEight(game);
    hireForTest(game.bob, "Hugh", "Hitman");
    giveOrder(game.gameState, game.alice, "domination-victory");
    giveOrder(game.gameState, game.bob, "sinister-victory");
    announceAndDecide(game.gameState);
    await runVictoryAttemptsStage(game.gameState, createStageTools());
    expect(game.gameState.victory).toMatchObject({ kind: "sinister", playerId: bobId });
  });
});
