import type { GameState } from "./game-state";

// The game's own time, in milliseconds. It stands still while the game is paused, so whatever is on show
// goes on from where it was.
export function readGameTime({ clock }: GameState): number {
  return (clock.pausedAt ?? Date.now()) - clock.millisecondsPaused;
}

// The time of day on the server's clock at which a moment of the game's time happened.
export function toServerTime({ clock }: GameState, gameTime: number): number {
  return gameTime + clock.millisecondsPaused;
}

export function pauseGameClock({ clock }: GameState): void {
  clock.pausedAt ??= Date.now();
}

export function resumeGameClock({ clock }: GameState): void {
  if (clock.pausedAt === null) return;
  clock.millisecondsPaused += Date.now() - clock.pausedAt;
  clock.pausedAt = null;
}

export function isGamePaused({ clock }: GameState): boolean {
  return clock.pausedAt !== null;
}
