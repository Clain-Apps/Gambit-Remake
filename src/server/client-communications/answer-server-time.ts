import type { ClientSocket } from "./client-socket";

// Lets a browser measure how its clock differs from this one, so that every screen can play a fight at
// the same moment.
export function answerServerTime(socket: ClientSocket): void {
  socket.on("readServerTime", (onAnswer: unknown) => {
    if (typeof onAnswer === "function") onAnswer(Date.now());
  });
}
