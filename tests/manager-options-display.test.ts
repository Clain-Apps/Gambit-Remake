import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { GameOnDisplay } from "@/client/ui/game-display/game-on-display";
import { createGameDisplayView } from "@/server/game/create-game-display-view";
import { createTestGame } from "@/server/game/game-for-tests";
import type { GameState } from "@/server/game/game-state";

function drawDisplay(gameState: GameState): string {
  const view = createGameDisplayView(gameState);
  return renderToStaticMarkup(createElement(GameOnDisplay, { view, onChooseAnotherGame() {} }));
}

// Draws the real screen from what the server really sends.
it("lights only the managers who are ready, and shows minutes and seconds", () => {
  const { gameState, alice } = createTestGame();
  alice.isReady = true;
  gameState.managerOptionsSecondsRemaining = 61;
  const screen = drawDisplay(gameState);
  for (const words of ["Robert", "Seth", "Alice", "Bob", "01:01"]) expect(screen).toContain(words);
  expect(screen.match(/alt="Ready"/g)).toHaveLength(1);
  expect(screen.match(/alt="Waiting"/g)).toHaveLength(1);
  expect(screen).not.toContain("<button");
});

it("keeps repeated roles, and stands without any job seekers", () => {
  const { gameState } = createTestGame();
  const professional = gameState.jobSeekers.find(({ kind }) => kind === "professional")!;
  const trainers = ["one", "two"].map((id) => ({
    ...professional,
    kind: "professional" as const,
    profession: "Trainer" as const,
    skill: 1,
    id,
  }));
  gameState.jobSeekers = trainers;
  expect(drawDisplay(gameState).match(/>Trainer</g)).toHaveLength(2);
  gameState.jobSeekers = [];
  expect(drawDisplay(gameState)).toContain("Job seekers");
});
