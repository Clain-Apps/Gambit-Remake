import { describe, expect, it } from "vitest";
import { readChatMessage, readLobbyPlayer } from "./lobby-payloads";

describe("lobby payloads", () => {
  it("reads a player from the connection handshake and trims their name", () => {
    expect(readLobbyPlayer({ playerId: "alice-id", playerName: "  Alice " })).toEqual({
      id: "alice-id",
      name: "Alice",
    });
  });

  it("refuses a handshake without a player name", () => {
    expect(readLobbyPlayer({ playerId: "alice-id", playerName: "   " })).toBeUndefined();
    expect(readLobbyPlayer({ playerId: "alice-id" })).toBeUndefined();
  });

  it("refuses a chat message that is not text or is too long", () => {
    expect(readChatMessage(42)).toBeUndefined();
    expect(readChatMessage("a".repeat(501))).toBeUndefined();
  });
});
