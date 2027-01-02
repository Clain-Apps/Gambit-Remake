import type { FighterModelChoice } from "../game/fighter-look";
import type { GameMode } from "../game/game-mode";
import type { ManagerPortrait } from "../game/portrait";
import type { Player } from "../player";
import type { LobbyState } from "./lobby-state";

export type ChatMessage = {
  id: string;
  playerName: string;
  message: string;
};

// What came of following somebody's invite: a seat in their game, or one as soon as they open a game.
export type InviteOutcome = "seated" | "waiting" | "not-found";

// "is-this-you" when somebody has saved a profile under that name, and this device does not know them.
// "closed" while new players are not being taken.
export type EntryOutcome = "entered" | "is-this-you" | "closed" | "refused";

export type MessagesToLobby = {
  // With isSomeoneElse they have already said that they are not the one known by that name.
  enterLobby: (
    playerName: string,
    isSomeoneElse: boolean,
    onAnswer: (outcome: EntryOutcome) => void,
  ) => void;
  leaveLobby: () => void;
  // Null leaves it to the game.
  chooseManager: (manager: ManagerPortrait | null) => void;
  createGame: () => void;
  joinGame: (gameId: string) => void;
  leaveGame: () => void;
  // Answers with the code at the end of their own link, or null when the server keeps no records.
  readInviteCode: (onAnswer: (inviteCode: string | null) => void) => void;
  acceptInvite: (inviteCode: string, onAnswer: (outcome: InviteOutcome) => void) => void;
  setLearning: (isLearning: boolean) => void;
  // Only the host's choice counts.
  chooseFighterModels: (fighterModels: FighterModelChoice) => void;
  chooseGameMode: (gameMode: GameMode) => void;
  startGame: () => void;
  sendGlobalChatMessage: (message: string) => void;
};

export type MessagesFromLobby = {
  // Who the client is in the lobby, or null when they have not set their name.
  playerUpdated: (player: Player | null) => void;
  lobbyStateUpdated: (lobbyState: LobbyState) => void;
  // Passed on to everybody connected, and not kept by the server.
  globalChatMessageSent: (chatMessage: ChatMessage) => void;
};
