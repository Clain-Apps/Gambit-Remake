import { setTimeout as waitMilliseconds } from "node:timers/promises";
import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { LabEdit, LabState } from "@/shared-types/manager-options-lab/lab-messages";
import { createPlayerGameView } from "../create-player-game-view";
import { findManager } from "../find-in-game";
import { setUpGame } from "../game-setup/set-up-game";
import type { GameState } from "../game-state";
import { carryOutCommand } from "../manager-decisions/carry-out-command";
import { runWeekLoop } from "../week-loop/run-week-loop";
import { applyLabEdit } from "./apply-lab-edit";
import { createLabState } from "./create-lab-state";

// Shown on a clock that is put back every second, so the manager options never run out.
const labManagerOptionsSeconds = 99 * 60 + 59;
const controlledManagerId = "lab-manager";

export type LabGame = {
  setInstant(isInstant: boolean): void;
  edit(edit: LabEdit): void;
  setReady(isReady: boolean, weekNumber: number): void;
  carryOutCommand(command: ManagerCommand): CommandAnswer;
  stop(): void;
};

// A real game for one person to try things in. Its opponents are always ready, and anything about it
// can be changed while the manager options are up.
export function createLabGame(
  opponentCount: number,
  send: (gameView: PlayerGameView, labState: LabState) => void,
): LabGame {
  const opponents = Array.from({ length: opponentCount }, (_, index) => ({
    id: `lab-opponent-${index + 1}`,
    name: `Opponent ${index + 1}`,
  }));
  const gameState = setUpGame([{ id: controlledManagerId, name: "You" }, ...opponents]);
  for (const manager of gameState.managers) manager.hasArrived = true;
  const stopController = new AbortController();
  const { signal } = stopController;
  let isInstant = false;

  function announce(): void {
    if (gameState.weekStage === "manager-options") holdOptionsOpen(gameState);
    // An instant week goes straight to the next options.
    else if (isInstant && gameState.weekStage !== "game-over") return;
    send(
      createPlayerGameView(gameState, controlledManagerId),
      createLabState(gameState, controlledManagerId, isInstant),
    );
  }

  async function wait(seconds: number): Promise<void> {
    const isSkipped = isInstant && gameState.weekStage !== "manager-options";
    await waitMilliseconds(isSkipped ? 0 : seconds * 1000, undefined, { signal });
  }

  async function run(): Promise<void> {
    try {
      await runWeekLoop(gameState, { wait, announceGameState: announce });
      gameState.weekStage = "game-over";
      announce();
    } catch (error) {
      if (!signal.aborted) console.error("The lab's week loop failed.", error);
    }
  }

  function setInstant(isNowInstant: boolean): void {
    isInstant = isNowInstant;
    announce();
  }

  // Changes are only safe while nothing is being resolved.
  function edit(labEdit: LabEdit): void {
    if (gameState.weekStage !== "manager-options") return;
    applyLabEdit(gameState, controlledManagerId, labEdit);
    announce();
  }

  function setReady(isReady: boolean, weekNumber: number): void {
    const manager = findManager(gameState, controlledManagerId);
    if (manager === undefined || gameState.weekStage !== "manager-options") return;
    if (gameState.weekNumber !== weekNumber) return;
    manager.isReady = isReady;
    announce();
  }

  function carryOutLabCommand(command: ManagerCommand): CommandAnswer {
    const answer = carryOutCommand(gameState, controlledManagerId, command);
    if (answer.isAccepted) announce();
    return answer;
  }

  function stop(): void {
    stopController.abort();
  }

  void run();

  return { setInstant, edit, setReady, carryOutCommand: carryOutLabCommand, stop };
}

function holdOptionsOpen(gameState: GameState): void {
  gameState.managerOptionsSecondsRemaining = labManagerOptionsSeconds;
  for (const manager of gameState.managers) {
    if (manager.id !== controlledManagerId) manager.isReady = true;
  }
}
