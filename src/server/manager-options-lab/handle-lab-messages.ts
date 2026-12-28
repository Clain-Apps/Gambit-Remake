import type { ClientSocket } from "@/server/client-communications/client-socket";
import { createLabGame, type LabGame } from "@/server/game/manager-options-lab/create-lab-game";
import { readManagerCommand } from "@/server/game/manager-decisions/read-manager-command";
import { labLimits } from "@/shared-types/manager-options-lab/lab-messages";
import { readLabEdit } from "./read-lab-edit";

// The lab is open to anybody who finds it, so only so many games of it run at once.
const maximumLabGames = 10;
let labGameCount = 0;

// One connection, one throwaway game, which ends when the connection does. It is not one of the games
// being played: nobody else can see or join it.
export function handleLabMessages(socket: ClientSocket): void {
  let labGame: LabGame | undefined;

  function stopLabGame(): void {
    if (labGame === undefined) return;
    labGame.stop();
    labGame = undefined;
    labGameCount -= 1;
  }

  socket.on("restartLab", (opponentCount: unknown) => {
    const [fewest, most] = labLimits.opponentCount;
    if (typeof opponentCount !== "number" || !Number.isInteger(opponentCount)) return;
    if (opponentCount < fewest || opponentCount > most) return;
    stopLabGame();
    if (labGameCount >= maximumLabGames) return;
    labGameCount += 1;
    labGame = createLabGame(opponentCount, (gameView, labState) => {
      socket.emit("labUpdated", gameView, labState);
    });
  });

  socket.on("setLabInstant", (isInstant: unknown) => {
    if (typeof isInstant === "boolean") labGame?.setInstant(isInstant);
  });

  socket.on("editLabGame", (value: unknown) => {
    const edit = readLabEdit(value);
    if (edit !== undefined) labGame?.edit(edit);
  });

  socket.on("setReady", (isReady: unknown, weekNumber: unknown) => {
    if (typeof isReady !== "boolean" || typeof weekNumber !== "number") return;
    labGame?.setReady(isReady, weekNumber);
  });

  socket.on("sendManagerCommand", (value: unknown, onAnswer: unknown) => {
    const command = readManagerCommand(value);
    const answer =
      command === undefined || labGame === undefined
        ? { isAccepted: false, reason: "The server did not understand that." }
        : labGame.carryOutCommand(command);
    if (typeof onAnswer === "function") onAnswer(answer);
  });

  socket.on("disconnect", stopLabGame);
}
