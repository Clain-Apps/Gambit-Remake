import { textLengthLimits } from "@/shared-types/communications/text-length-limits";
import type { Player } from "@/shared-types/player";

const playerIdMaximumLength = 64;
const gameIdMaximumLength = 64;

function readTrimmedText(value: unknown, maximumLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (text.length === 0 || text.length > maximumLength) return undefined;
  return text;
}

export function readPlayer(handshakeAuth: Record<string, unknown>): Player | undefined {
  const { playerId, playerName } = handshakeAuth;
  const id = readTrimmedText(playerId, playerIdMaximumLength);
  const name = readTrimmedText(playerName, textLengthLimits.playerName);
  if (id === undefined || name === undefined) return undefined;
  return { id, name };
}

export function readGameId(value: unknown): string | undefined {
  return readTrimmedText(value, gameIdMaximumLength);
}

export function readChatMessage(value: unknown): string | undefined {
  return readTrimmedText(value, textLengthLimits.chatMessage);
}

export function readReadyFlag(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}
