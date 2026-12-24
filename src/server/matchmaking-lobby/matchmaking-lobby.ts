import type {
  ChatMessage,
  GameBeingCreated,
  LobbyState,
} from "@/shared-types/matchmaking-lobby/lobby-state";
import type { ManagerPortrait } from "@/shared-types/game/portrait";
import type { Player } from "@/shared-types/player";

const globalChatHistoryLimit = 100;

export type MatchmakingLobby = {
  enter(player: Player): void;
  leave(playerId: string): void;
  findPlayer(playerId: string): Player | undefined;
  // Undefined takes the choice back. Nobody can choose a manager somebody else in their game has.
  chooseManager(playerId: string, manager: ManagerPortrait | undefined): void;
  createGame(playerId: string): void;
  joinGame(playerId: string, gameId: string): void;
  leaveGame(playerId: string): void;
  startGame(playerId: string): GameBeingCreated | undefined;
  // Undefined when the display leaves its game.
  setGameOnDisplay(displayId: string, gameId: string | undefined): void;
  // Also for a game that has started.
  isGameOnDisplay(gameId: string): boolean;
  addGlobalChatMessage(playerId: string, message: string): void;
  readLobbyState(): LobbyState;
};

// Where players meet before a game: who is online, the games being created, and the global chat.
export function createMatchmakingLobby(): MatchmakingLobby {
  const onlinePlayers = new Map<string, Player>();
  let gamesBeingCreated: GameBeingCreated[] = [];
  const gameIdsByDisplay = new Map<string, string>();
  let globalChat: ChatMessage[] = [];

  function findGameWithPlayer(playerId: string): GameBeingCreated | undefined {
    return gamesBeingCreated.find((game) => game.players.some((player) => player.id === playerId));
  }

  function enter(player: Player): void {
    const chosenManager = findPlayer(player.id)?.chosenManager;
    onlinePlayers.set(player.id, chosenManager ? { ...player, chosenManager } : player);
  }

  function leave(playerId: string): void {
    leaveGame(playerId);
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

    const updatedPlayer: Player = { ...player, chosenManager: manager };
    onlinePlayers.set(playerId, updatedPlayer);
    gamesBeingCreated = gamesBeingCreated.map((otherGame) => ({
      ...otherGame,
      creator: otherGame.creator.id === playerId ? updatedPlayer : otherGame.creator,
      players: otherGame.players.map((other) => (other.id === playerId ? updatedPlayer : other)),
    }));
  }

  function createGame(playerId: string): void {
    const creator = findPlayer(playerId);
    if (creator === undefined || findGameWithPlayer(playerId) !== undefined) return;
    gamesBeingCreated = [
      ...gamesBeingCreated,
      { id: crypto.randomUUID(), creator, players: [creator] },
    ];
  }

  function joinGame(playerId: string, gameId: string): void {
    const game = gamesBeingCreated.find(({ id }) => id === gameId);
    if (game === undefined || findGameWithPlayer(playerId) !== undefined) return;
    // Whoever was in the game first keeps their manager.
    const chosenManager = findPlayer(playerId)?.chosenManager;
    if (chosenManager !== undefined && isManagerTaken(chosenManager, game.players)) {
      chooseManager(playerId, undefined);
    }
    const player = findPlayer(playerId);
    if (player === undefined) return;
    gamesBeingCreated = gamesBeingCreated.map((game) =>
      game.id === gameId ? { ...game, players: [...game.players, player] } : game,
    );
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

  function addGlobalChatMessage(playerId: string, message: string): void {
    const player = findPlayer(playerId);
    if (player === undefined) return;
    globalChat = [
      ...globalChat,
      { id: crypto.randomUUID(), playerName: player.name, message },
    ].slice(-globalChatHistoryLimit);
  }

  function readLobbyState(): LobbyState {
    return {
      onlinePlayers: [...onlinePlayers.values()],
      gamesBeingCreated,
      // A display can still be on a game that has started or was called off.
      gameIdsOnDisplays: [...gameIdsByDisplay.values()].filter((gameId) =>
        gamesBeingCreated.some(({ id }) => id === gameId),
      ),
      globalChat,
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
    startGame,
    setGameOnDisplay,
    isGameOnDisplay,
    addGlobalChatMessage,
    readLobbyState,
  };
}

function isManagerTaken(manager: ManagerPortrait, players: Player[]): boolean {
  return players.some(({ chosenManager }) => chosenManager === manager);
}
