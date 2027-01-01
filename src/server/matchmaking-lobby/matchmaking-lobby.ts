import type { GameBeingCreated, LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type { FighterModelChoice } from "@/shared-types/game/fighter-look";
import type { GameMode } from "@/shared-types/game/game-mode";
import { managerPortraits, type ManagerPortrait } from "@/shared-types/game/portrait";
import type { Player } from "@/shared-types/player";

export type MatchmakingLobby = {
  enter(player: Player): void;
  leave(playerId: string): void;
  findPlayer(playerId: string): Player | undefined;
  // Undefined asks for another at random. Nobody can choose a manager somebody else in their game has.
  chooseManager(playerId: string, manager: ManagerPortrait | undefined): void;
  createGame(playerId: string): void;
  joinGame(playerId: string, gameId: string): void;
  leaveGame(playerId: string): void;
  // Seats an invited player beside whoever invited them, now or as soon as that player is in a game.
  // Answers whether they have a seat.
  followInviter(playerId: string, inviterId: string): boolean;
  setLearning(playerId: string, isLearning: boolean): void;
  // Only for a game they created.
  chooseFighterModels(playerId: string, fighterModels: FighterModelChoice): void;
  chooseGameMode(playerId: string, gameMode: GameMode): void;
  startGame(playerId: string): GameBeingCreated | undefined;
  // Undefined when the display leaves its game.
  setGameOnDisplay(displayId: string, gameId: string | undefined): void;
  // Also for a game that has started.
  isGameOnDisplay(gameId: string): boolean;
  readLobbyState(): LobbyState;
};

// Where players meet before a game: who is online, and the games being created.
export function createMatchmakingLobby(): MatchmakingLobby {
  const onlinePlayers = new Map<string, Player>();
  let gamesBeingCreated: GameBeingCreated[] = [];
  const gameIdsByDisplay = new Map<string, string>();
  // Who is waiting for a seat, and for whose game.
  const inviterIdsByPlayer = new Map<string, string>();

  function findGameWithPlayer(playerId: string): GameBeingCreated | undefined {
    return gamesBeingCreated.find((game) => game.players.some((player) => player.id === playerId));
  }

  // Everybody arrives as a manager, so that they can see who they will be.
  function enter(player: Player): void {
    const chosenManager =
      findPlayer(player.id)?.chosenManager ??
      player.chosenManager ??
      dealManager([...onlinePlayers.values()]);
    const isLearning = findPlayer(player.id)?.isLearning;
    onlinePlayers.set(player.id, { ...player, chosenManager, isLearning });
  }

  function leave(playerId: string): void {
    leaveGame(playerId);
    inviterIdsByPlayer.delete(playerId);
    onlinePlayers.delete(playerId);
  }

  function findPlayer(playerId: string): Player | undefined {
    return onlinePlayers.get(playerId);
  }

  function chooseManager(playerId: string, manager: ManagerPortrait | undefined): void {
    const player = findPlayer(playerId);
    if (player === undefined) return;
    const game = findGameWithPlayer(playerId);
    const others = game?.players.filter(({ id }) => id !== playerId) ?? [];
    if (manager !== undefined && isManagerTaken(manager, others)) return;
    const chosenManager = manager ?? dealManager([...others, player]);

    updatePlayer({ ...player, chosenManager });
  }

  function setLearning(playerId: string, isLearning: boolean): void {
    const player = findPlayer(playerId);
    if (player !== undefined) updatePlayer({ ...player, isLearning });
  }

  // Everywhere they are listed.
  function updatePlayer(player: Player): void {
    onlinePlayers.set(player.id, player);
    gamesBeingCreated = gamesBeingCreated.map((game) => ({
      ...game,
      creator: game.creator.id === player.id ? player : game.creator,
      players: game.players.map((other) => (other.id === player.id ? player : other)),
    }));
  }

  function createGame(playerId: string): void {
    const creator = findPlayer(playerId);
    if (creator === undefined || findGameWithPlayer(playerId) !== undefined) return;
    gamesBeingCreated = [
      ...gamesBeingCreated,
      {
        id: crypto.randomUUID(),
        creator,
        players: [creator],
        fighterModels: "latest",
        gameMode: "advanced",
      },
    ];
    seatFollowers(playerId);
  }

  function followInviter(playerId: string, inviterId: string): boolean {
    const invitersGame = findGameWithPlayer(inviterId);
    if (invitersGame !== undefined && invitersGame === findGameWithPlayer(playerId)) return true;
    if (playerId === inviterId || findPlayer(playerId) === undefined) return false;
    // An invite is the later wish, so it takes them out of a game they had joined.
    leaveGame(playerId);
    inviterIdsByPlayer.set(playerId, inviterId);
    seatFollowers(inviterId);
    return findGameWithPlayer(playerId) !== undefined;
  }

  function seatFollowers(inviterId: string): void {
    const game = findGameWithPlayer(inviterId);
    if (game === undefined) return;
    for (const [playerId, theirInviterId] of inviterIdsByPlayer) {
      if (theirInviterId === inviterId) joinGame(playerId, game.id);
    }
  }

  function joinGame(playerId: string, gameId: string): void {
    const game = gamesBeingCreated.find(({ id }) => id === gameId);
    if (game === undefined || findGameWithPlayer(playerId) !== undefined) return;
    // Whoever was in the game first keeps their manager.
    const chosenManager = findPlayer(playerId)?.chosenManager;
    if (chosenManager !== undefined && isManagerTaken(chosenManager, game.players)) {
      const freeManager = dealManager(game.players);
      if (freeManager !== undefined) chooseManager(playerId, freeManager);
    }
    const player = findPlayer(playerId);
    if (player === undefined) return;
    gamesBeingCreated = gamesBeingCreated.map((game) =>
      game.id === gameId ? { ...game, players: [...game.players, player] } : game,
    );
    inviterIdsByPlayer.delete(playerId);
    // Somebody may be waiting for this player, who is now in a game.
    seatFollowers(playerId);
  }

  function leaveGame(playerId: string): void {
    const game = findGameWithPlayer(playerId);
    if (game === undefined) return;
    if (game.creator.id === playerId) {
      gamesBeingCreated = gamesBeingCreated.filter((otherGame) => otherGame.id !== game.id);
      return;
    }
    gamesBeingCreated = gamesBeingCreated.map((otherGame) =>
      otherGame.id === game.id
        ? { ...otherGame, players: otherGame.players.filter((player) => player.id !== playerId) }
        : otherGame,
    );
  }

  function chooseFighterModels(playerId: string, fighterModels: FighterModelChoice): void {
    gamesBeingCreated = gamesBeingCreated.map((game) =>
      game.creator.id === playerId ? { ...game, fighterModels } : game,
    );
  }

  function chooseGameMode(playerId: string, gameMode: GameMode): void {
    gamesBeingCreated = gamesBeingCreated.map((game) =>
      game.creator.id === playerId ? { ...game, gameMode } : game,
    );
  }

  // Only the creator can start their game. It leaves the lobby and is returned to be played.
  function startGame(playerId: string): GameBeingCreated | undefined {
    const game = findGameWithPlayer(playerId);
    if (game?.creator.id !== playerId) return undefined;
    gamesBeingCreated = gamesBeingCreated.filter((otherGame) => otherGame.id !== game.id);
    return game;
  }

  function setGameOnDisplay(displayId: string, gameId: string | undefined): void {
    if (gameId === undefined) gameIdsByDisplay.delete(displayId);
    else gameIdsByDisplay.set(displayId, gameId);
  }

  function isGameOnDisplay(gameId: string): boolean {
    return [...gameIdsByDisplay.values()].includes(gameId);
  }

  function readLobbyState(): LobbyState {
    return {
      onlinePlayers: [...onlinePlayers.values()],
      gamesBeingCreated,
      // A display can still be on a game that has started or was called off.
      gameIdsOnDisplays: [...gameIdsByDisplay.values()].filter((gameId) =>
        gamesBeingCreated.some(({ id }) => id === gameId),
      ),
    };
  }

  return {
    enter,
    leave,
    findPlayer,
    chooseManager,
    createGame,
    joinGame,
    leaveGame,
    followInviter,
    setLearning,
    chooseFighterModels,
    chooseGameMode,
    startGame,
    setGameOnDisplay,
    isGameOnDisplay,
    readLobbyState,
  };
}

// A random manager that none of these players has. Undefined when they have them all.
function dealManager(players: Player[]): ManagerPortrait | undefined {
  const freeManagers = managerPortraits.filter((manager) => !isManagerTaken(manager, players));
  return freeManagers[Math.floor(Math.random() * freeManagers.length)];
}

function isManagerTaken(manager: ManagerPortrait, players: Player[]): boolean {
  return players.some(({ chosenManager }) => chosenManager === manager);
}
