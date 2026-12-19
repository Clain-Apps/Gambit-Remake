import { describe, expect, it } from "vitest";
import { createLobbyHost } from "./lobby-host";

const alice = { id: "alice-id", name: "Alice" };
const bob = { id: "bob-id", name: "Bob" };

function createLobbyHostWithAliceAndBob() {
  const lobbyHost = createLobbyHost();
  lobbyHost.connectPlayer(alice);
  lobbyHost.connectPlayer(bob);
  return lobbyHost;
}

describe("lobby host", () => {
  it("lists every connected player as online", () => {
    const lobbyHost = createLobbyHostWithAliceAndBob();
    expect(lobbyHost.readLobbyState().onlinePlayers).toEqual([alice, bob]);
  });

  it("lets a second player join a game another player created", () => {
    const lobbyHost = createLobbyHostWithAliceAndBob();
    lobbyHost.createGame(alice.id);
    const [game] = lobbyHost.readLobbyState().gamesBeingCreated;
    lobbyHost.joinGame(bob.id, game.id);

    expect(lobbyHost.readLobbyState().gamesBeingCreated).toEqual([
      { id: game.id, creator: alice, players: [alice, bob] },
    ]);
  });

  it("keeps a player in only one game at a time", () => {
    const lobbyHost = createLobbyHostWithAliceAndBob();
    lobbyHost.createGame(alice.id);
    lobbyHost.createGame(alice.id);
    const [game] = lobbyHost.readLobbyState().gamesBeingCreated;
    lobbyHost.joinGame(alice.id, game.id);

    expect(lobbyHost.readLobbyState().gamesBeingCreated).toEqual([
      { id: game.id, creator: alice, players: [alice] },
    ]);
  });

  it("cancels the game when its creator leaves", () => {
    const lobbyHost = createLobbyHostWithAliceAndBob();
    lobbyHost.createGame(alice.id);
    lobbyHost.joinGame(bob.id, lobbyHost.readLobbyState().gamesBeingCreated[0].id);
    lobbyHost.leaveGame(alice.id);

    expect(lobbyHost.readLobbyState().gamesBeingCreated).toEqual([]);
  });

  it("removes a joined player who leaves without cancelling the game", () => {
    const lobbyHost = createLobbyHostWithAliceAndBob();
    lobbyHost.createGame(alice.id);
    const [game] = lobbyHost.readLobbyState().gamesBeingCreated;
    lobbyHost.joinGame(bob.id, game.id);
    lobbyHost.leaveGame(bob.id);

    expect(lobbyHost.readLobbyState().gamesBeingCreated).toEqual([
      { id: game.id, creator: alice, players: [alice] },
    ]);
  });

  it("lets only the creator start a game, which takes it out of the lobby", () => {
    const lobbyHost = createLobbyHostWithAliceAndBob();
    lobbyHost.createGame(alice.id);
    const [game] = lobbyHost.readLobbyState().gamesBeingCreated;
    lobbyHost.joinGame(bob.id, game.id);

    expect(lobbyHost.startGame(bob.id)).toBeUndefined();
    expect(lobbyHost.startGame(alice.id)).toEqual({
      id: game.id,
      creator: alice,
      players: [alice, bob],
    });
    expect(lobbyHost.readLobbyState().gamesBeingCreated).toEqual([]);
  });

  it("takes a player out of the lobby and their game when their last connection closes", () => {
    const lobbyHost = createLobbyHostWithAliceAndBob();
    lobbyHost.connectPlayer(alice);
    lobbyHost.createGame(alice.id);

    lobbyHost.disconnectPlayer(alice.id);
    expect(lobbyHost.readLobbyState().onlinePlayers).toEqual([alice, bob]);

    lobbyHost.disconnectPlayer(alice.id);
    expect(lobbyHost.readLobbyState().onlinePlayers).toEqual([bob]);
    expect(lobbyHost.readLobbyState().gamesBeingCreated).toEqual([]);
  });

  it("shares global chat messages from online players only", () => {
    const lobbyHost = createLobbyHostWithAliceAndBob();
    lobbyHost.addGlobalChatMessage(bob.id, "Ready when you are");
    lobbyHost.addGlobalChatMessage("unknown-id", "Hello?");

    expect(lobbyHost.readLobbyState().globalChat).toEqual([
      { id: expect.any(String), playerName: "Bob", message: "Ready when you are" },
    ]);
  });
});
