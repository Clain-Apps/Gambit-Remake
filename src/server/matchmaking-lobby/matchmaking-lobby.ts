import type {
  ChatMessage,
  GameBeingCreated,
  LobbyState,
} from "@/shared-types/matchmaking-lobby/lobby-state";
import type { Player } from "@/shared-types/player";

const globalChatHistoryLimit = 100;

export type MatchmakingLobby = {
  enter(player: Player): void;
  leave(playerId: string): void;
  findPlayer(playerId: string): Player | undefined;
  createGame(playerId: string): void;
  joinGame(playerId: string, gameId: string): void;
  leaveGame(playerId: string): void;
  startGame(playerId: string): GameBeingCreated | undefined;
  // Undefined when the display leaves its game.
  setGameOnDisplay(displayId: string, gameId: string | undefined): void;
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
    onlinePlayers.set(player.id, player);
  }

  function leave(playerId: string): void {
    leaveGame(playerId);
    onlinePlayers.delete(playerId);
  }

  function findPlayer(playerId: string): Player | undefined {
    return onlinePlayers.get(playerId);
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
    const player = findPlayer(playerId);
    if (player === undefined || findGameWithPlayer(playerId) !== undefined) return;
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
    createGame,
    joinGame,
    leaveGame,
    startGame,
    setGameOnDisplay,
    addGlobalChatMessage,
    readLobbyState,
  };
}
