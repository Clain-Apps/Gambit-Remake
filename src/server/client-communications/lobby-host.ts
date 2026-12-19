import type {
  ChatMessage,
  GameBeingCreated,
  LobbyState,
} from "@/shared-types/communications/lobby-state";
import type { Player } from "@/shared-types/player";

const globalChatHistoryLimit = 100;

export type LobbyHost = {
  connectPlayer(player: Player): void;
  disconnectPlayer(playerId: string): void;
  createGame(playerId: string): void;
  joinGame(playerId: string, gameId: string): void;
  leaveGame(playerId: string): void;
  startGame(playerId: string): GameBeingCreated | undefined;
  addGlobalChatMessage(playerId: string, message: string): void;
  readLobbyState(): LobbyState;
};

type ConnectedPlayer = {
  player: Player;
  connectionCount: number;
};

export function createLobbyHost(): LobbyHost {
  const connectedPlayers = new Map<string, ConnectedPlayer>();
  let gamesBeingCreated: GameBeingCreated[] = [];
  let globalChat: ChatMessage[] = [];

  function findGameWithPlayer(playerId: string): GameBeingCreated | undefined {
    return gamesBeingCreated.find((game) => game.players.some((player) => player.id === playerId));
  }

  function connectPlayer(player: Player): void {
    const connectedPlayer = connectedPlayers.get(player.id);
    connectedPlayers.set(player.id, {
      player,
      connectionCount: (connectedPlayer?.connectionCount ?? 0) + 1,
    });
  }

  // A reconnecting browser can open its new connection before the server notices the old one closed,
  // so a player only leaves the lobby when their last connection closes.
  function disconnectPlayer(playerId: string): void {
    const connectedPlayer = connectedPlayers.get(playerId);
    if (connectedPlayer === undefined) return;
    if (connectedPlayer.connectionCount > 1) {
      connectedPlayers.set(playerId, {
        ...connectedPlayer,
        connectionCount: connectedPlayer.connectionCount - 1,
      });
      return;
    }
    connectedPlayers.delete(playerId);
    leaveGame(playerId);
  }

  function createGame(playerId: string): void {
    const creator = connectedPlayers.get(playerId)?.player;
    if (creator === undefined || findGameWithPlayer(playerId) !== undefined) return;
    gamesBeingCreated = [
      ...gamesBeingCreated,
      { id: crypto.randomUUID(), creator, players: [creator] },
    ];
  }

  function joinGame(playerId: string, gameId: string): void {
    const player = connectedPlayers.get(playerId)?.player;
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

  function addGlobalChatMessage(playerId: string, message: string): void {
    const player = connectedPlayers.get(playerId)?.player;
    if (player === undefined) return;
    globalChat = [
      ...globalChat,
      { id: crypto.randomUUID(), playerName: player.name, message },
    ].slice(-globalChatHistoryLimit);
  }

  function readLobbyState(): LobbyState {
    return {
      onlinePlayers: [...connectedPlayers.values()].map(({ player }) => player),
      gamesBeingCreated,
      globalChat,
    };
  }

  return {
    connectPlayer,
    disconnectPlayer,
    createGame,
    joinGame,
    leaveGame,
    startGame,
    addGlobalChatMessage,
    readLobbyState,
  };
}
