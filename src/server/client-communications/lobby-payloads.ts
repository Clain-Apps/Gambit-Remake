import type { LobbyPlayer } from "@/shared-types/communications/lobby-state";

const playerIdMaximumLength = 64;
const playerNameMaximumLength = 24;
const gameIdMaximumLength = 64;
const chatMessageMaximumLength = 500;

function readTrimmedText(value: unknown, maximumLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (text.length === 0 || text.length > maximumLength) return undefined;
  return text;
}

export function readLobbyPlayer(handshakeAuth: Record<string, unknown>): LobbyPlayer | undefined {
  const { playerId, playerName } = handshakeAuth;
  const id = readTrimmedText(playerId, playerIdMaximumLength);
  const name = readTrimmedText(playerName, playerNameMaximumLength);
  if (id === undefined || name === undefined) return undefined;
  return { id, name };
}

export function readGameId(value: unknown): string | undefined {
  return readTrimmedText(value, gameIdMaximumLength);
}

export function readChatMessage(value: unknown): string | undefined {
  return readTrimmedText(value, chatMessageMaximumLength);
}

export function readReadyFlag(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}
