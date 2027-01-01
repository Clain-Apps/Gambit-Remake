import { describe, expect, it } from "vitest";
import { createMatchmakingLobby } from "./matchmaking-lobby";

const alice = { id: "alice-id", name: "Alice", chosenManager: "manager-07" as const };
const bob = { id: "bob-id", name: "Bob", chosenManager: "manager-08" as const };

function createMatchmakingLobbyWithAliceAndBob() {
  const matchmakingLobby = createMatchmakingLobby();
  matchmakingLobby.enter(alice);
  matchmakingLobby.enter(bob);
  return matchmakingLobby;
}

describe("matchmaking lobby", () => {
  it("lists every player who entered as online", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    expect(matchmakingLobby.readLobbyState().onlinePlayers).toEqual([alice, bob]);
  });

  it("lets a second player join a game another player created", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.createGame(alice.id);
    const [game] = matchmakingLobby.readLobbyState().gamesBeingCreated;
    matchmakingLobby.joinGame(bob.id, game.id);

    expect(matchmakingLobby.readLobbyState().gamesBeingCreated).toEqual([
      {
        id: game.id,
        creator: alice,
        players: [alice, bob],
        fighterModels: "latest",
        gameMode: "advanced",
      },
    ]);
  });

  it("keeps a player in only one game at a time", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.createGame(alice.id);
    matchmakingLobby.createGame(alice.id);
    const [game] = matchmakingLobby.readLobbyState().gamesBeingCreated;
    matchmakingLobby.joinGame(alice.id, game.id);

    expect(matchmakingLobby.readLobbyState().gamesBeingCreated).toEqual([
      {
        id: game.id,
        creator: alice,
        players: [alice],
        fighterModels: "latest",
        gameMode: "advanced",
      },
    ]);
  });

  it("seats somebody invited as soon as their inviter has a game", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    expect(matchmakingLobby.followInviter(bob.id, alice.id)).toBe(false);
    matchmakingLobby.createGame(alice.id);

    const [game] = matchmakingLobby.readLobbyState().gamesBeingCreated;
    expect(game.players.map(({ id }) => id)).toEqual([alice.id, bob.id]);
    expect(matchmakingLobby.followInviter(bob.id, alice.id)).toBe(true);
  });

  it("shows the others in a game who is still learning", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.createGame(alice.id);
    matchmakingLobby.followInviter(bob.id, alice.id);
    matchmakingLobby.setLearning(bob.id, true);
    expect(matchmakingLobby.readLobbyState().gamesBeingCreated[0].players[1].isLearning).toBe(true);
  });

  it("cancels the game when its creator leaves", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.createGame(alice.id);
    matchmakingLobby.joinGame(bob.id, matchmakingLobby.readLobbyState().gamesBeingCreated[0].id);
    matchmakingLobby.leaveGame(alice.id);

    expect(matchmakingLobby.readLobbyState().gamesBeingCreated).toEqual([]);
  });

  it("removes a joined player who leaves without cancelling the game", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.createGame(alice.id);
    const [game] = matchmakingLobby.readLobbyState().gamesBeingCreated;
    matchmakingLobby.joinGame(bob.id, game.id);
    matchmakingLobby.leaveGame(bob.id);

    expect(matchmakingLobby.readLobbyState().gamesBeingCreated).toEqual([
      {
        id: game.id,
        creator: alice,
        players: [alice],
        fighterModels: "latest",
        gameMode: "advanced",
      },
    ]);
  });

  it("lets only the creator start a game, which takes it out of the lobby", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.createGame(alice.id);
    const [game] = matchmakingLobby.readLobbyState().gamesBeingCreated;
    matchmakingLobby.joinGame(bob.id, game.id);

    expect(matchmakingLobby.startGame(bob.id)).toBeUndefined();
    expect(matchmakingLobby.startGame(alice.id)).toEqual({
      id: game.id,
      creator: alice,
      players: [alice, bob],
      fighterModels: "latest",
      gameMode: "advanced",
    });
    expect(matchmakingLobby.readLobbyState().gamesBeingCreated).toEqual([]);
  });

  it("starts a game with the latest fighter models unless its creator chooses legacy", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.createGame(alice.id);
    const [game] = matchmakingLobby.readLobbyState().gamesBeingCreated;
    matchmakingLobby.joinGame(bob.id, game.id);
    function readChoice() {
      return matchmakingLobby.readLobbyState().gamesBeingCreated[0].fighterModels;
    }

    matchmakingLobby.chooseFighterModels(bob.id, "legacy");
    expect(readChoice()).toBe("latest");
    matchmakingLobby.chooseFighterModels(alice.id, "legacy");
    expect(readChoice()).toBe("legacy");
    expect(matchmakingLobby.startGame(alice.id)?.fighterModels).toBe("legacy");
  });

  it("takes a player out of the lobby and their game when they leave", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.createGame(alice.id);
    matchmakingLobby.leave(alice.id);

    expect(matchmakingLobby.findPlayer(alice.id)).toBeUndefined();
    expect(matchmakingLobby.readLobbyState().onlinePlayers).toEqual([bob]);
    expect(matchmakingLobby.readLobbyState().gamesBeingCreated).toEqual([]);
  });

  it("keeps a returning player in the game they created", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.createGame(alice.id);
    matchmakingLobby.enter(alice);

    expect(matchmakingLobby.readLobbyState().onlinePlayers).toEqual([alice, bob]);
    expect(matchmakingLobby.readLobbyState().gamesBeingCreated).toHaveLength(1);
  });

  it("lets nobody take the manager of somebody in the same game", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.chooseManager(alice.id, "manager-01");
    matchmakingLobby.chooseManager(bob.id, "manager-01");
    matchmakingLobby.createGame(alice.id);
    matchmakingLobby.joinGame(bob.id, matchmakingLobby.readLobbyState().gamesBeingCreated[0].id);

    function readChoices() {
      const [game] = matchmakingLobby.readLobbyState().gamesBeingCreated;
      return game.players.map(({ chosenManager }) => chosenManager);
    }
    const [, dealtToBob] = readChoices();
    expect(dealtToBob).toBeDefined();
    expect(dealtToBob).not.toBe("manager-01");
    matchmakingLobby.chooseManager(bob.id, "manager-01");
    expect(readChoices()).toEqual(["manager-01", dealtToBob]);
    matchmakingLobby.chooseManager(bob.id, "manager-02");
    expect(readChoices()).toEqual(["manager-01", "manager-02"]);
  });

  it("gives everybody who enters a manager of their own", () => {
    const matchmakingLobby = createMatchmakingLobby();
    for (const id of ["one", "two", "three", "four"]) matchmakingLobby.enter({ id, name: id });
    const managers = matchmakingLobby
      .readLobbyState()
      .onlinePlayers.map(({ chosenManager }) => chosenManager);
    expect(managers).not.toContain(undefined);
    expect(new Set(managers).size).toBe(4);
  });

  it("keeps the chosen manager when a player reconnects", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.chooseManager(alice.id, "manager-03");
    matchmakingLobby.enter(alice);
    expect(matchmakingLobby.findPlayer(alice.id)?.chosenManager).toBe("manager-03");
  });

  it("shows which games have a display, until the display leaves or the game is gone", () => {
    const matchmakingLobby = createMatchmakingLobbyWithAliceAndBob();
    matchmakingLobby.createGame(alice.id);
    const [game] = matchmakingLobby.readLobbyState().gamesBeingCreated;
    matchmakingLobby.setGameOnDisplay("television", game.id);
    matchmakingLobby.setGameOnDisplay("projector", game.id);
    matchmakingLobby.setGameOnDisplay("lost-display", "unknown-game");
    expect(matchmakingLobby.readLobbyState().gameIdsOnDisplays).toEqual([game.id, game.id]);

    matchmakingLobby.setGameOnDisplay("projector", undefined);
    expect(matchmakingLobby.readLobbyState().gameIdsOnDisplays).toEqual([game.id]);

    matchmakingLobby.leaveGame(alice.id);
    expect(matchmakingLobby.readLobbyState().gameIdsOnDisplays).toEqual([]);
  });
});
