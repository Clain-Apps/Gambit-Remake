// The host's choice of how much there is to the game.
export const gameModes = ["advanced", "simple"] as const;

export type GameMode = (typeof gameModes)[number];
