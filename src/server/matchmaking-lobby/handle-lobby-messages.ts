import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import { readText } from "@/server/client-communications/read-text";
import { whenClientHasGone } from "@/server/client-communications/when-client-has-gone";
import type { ActiveGames } from "@/server/game/active-games";
import { fighterModelChoices } from "@/shared-types/game/fighter-look";
import { gameModes } from "@/shared-types/game/game-mode";
import { managerPortraits, type ManagerPortrait } from "@/shared-types/game/portrait";
import type { EntryOutcome, InviteOutcome } from "@/shared-types/matchmaking-lobby/lobby-messages";
import { textLengthLimits } from "@/shared-types/matchmaking-lobby/text-length-limits";
import type { Player } from "@/shared-types/player";
import type { MatchmakingLobby } from "./matchmaking-lobby";

const gameIdMaximumLength = 64;
const inviteCodeMaximumLength = 16;
// Enough to refresh the page without losing a seat.
const secondsToReconnect = 5;

// Who the lobby's player is from one visit to the next.
export type LobbyAccount = {
  // False when that name means somebody else on this device.
  isThisPlayer(playerName: string): Promise<boolean>;
  // False when new players are not being taken and this name is nobody known on this device.
  mayEnterAs(playerName: string): Promise<boolean>;
  // Whether somebody on other devices has saved a profile under that name.
  isSavedElsewhere(playerName: string): Promise<boolean>;
  savedManager(): ManagerPortrait | undefined;
  rememberPlayer(player: Player): void;
  readInviteCode(): Promise<string | undefined>;
  findInviterId(inviteCode: string): Promise<string | undefined>;
};

// Passes one client's messages to the lobby, and tells every client when the lobby changes.
export function handleLobbyMessages(
  socket: ClientSocket,
  clientSockets: ClientSockets,
  clientId: string,
  matchmakingLobby: MatchmakingLobby,
  activeGames: ActiveGames,
  account: LobbyAccount,
  // Whether the name their browser sent can be taken as who they are.
  canEnter: boolean,
  // Brings the player here from whichever page they were on.
  becomeActivePage: () => void,
  recordStep: (step: "named" | "invite-accepted" | "game-started", detail?: string) => void,
): void {
  function announceLobbyState(): void {
    clientSockets.emit("lobbyStateUpdated", matchmakingLobby.readLobbyState());
  }

  function announcePlayer(): void {
    const player = matchmakingLobby.findPlayer(clientId) ?? null;
    clientSockets.to(clientId).emit("playerUpdated", player);
  }

  function rememberCurrentPlayer(): void {
    const player = matchmakingLobby.findPlayer(clientId);
    if (player !== undefined) account.rememberPlayer(player);
  }

  function enterLobby(name: string): void {
    becomeActivePage();
    const claimedManager = managerPortraits.find(
      (portrait) => portrait === socket.handshake.auth.manager,
    );
    const chosenManager = account.savedManager() ?? claimedManager;
    matchmakingLobby.enter({ id: clientId, name, chosenManager });
    rememberCurrentPlayer();
    announcePlayer();
    announceLobbyState();
  }

  async function answerEntry(name: string, isSomeoneElse: boolean): Promise<EntryOutcome> {
    if (!isSomeoneElse && (await account.isSavedElsewhere(name))) return "is-this-you";
    if (!(await account.mayEnterAs(name))) return "closed";
    if (await account.isThisPlayer(name)) {
      enterLobby(name);
      recordStep("named");
    } else socket.emit("playerSwitched", name);
    return "entered";
  }

  // Only resume a lobby the current page already entered.
  const returningName = canEnter
    ? readText(socket.handshake.auth.playerName, textLengthLimits.playerName)
    : undefined;
  if (returningName !== undefined) enterLobby(returningName);
  else {
    socket.emit("playerUpdated", null);
    socket.emit("lobbyStateUpdated", matchmakingLobby.readLobbyState());
  }

  socket.on(
    "enterLobby",
    async (playerName: unknown, isSomeoneElse: unknown, onAnswer: unknown) => {
      const name = readText(playerName, textLengthLimits.playerName);
      const outcome =
        name === undefined ? "refused" : await answerEntry(name, isSomeoneElse === true);
      if (typeof onAnswer === "function") onAnswer(outcome);
    },
  );

  socket.on("leaveLobby", () => {
    matchmakingLobby.leave(clientId);
    announcePlayer();
    announceLobbyState();
  });

  socket.on("chooseManager", (value: unknown) => {
    const manager = managerPortraits.find((portrait) => portrait === value);
    if (manager === undefined && value !== null) return;
    matchmakingLobby.chooseManager(clientId, manager);
    // Their browser has to hear which one chance gave them, to remember it.
    if (value === null) announcePlayer();
    rememberCurrentPlayer();
    announceLobbyState();
  });

  socket.on("createGame", () => {
    matchmakingLobby.createGame(clientId);
    announceLobbyState();
  });

  socket.on("joinGame", (value: unknown) => {
    const gameId = readText(value, gameIdMaximumLength);
    if (gameId === undefined) return;
    matchmakingLobby.joinGame(clientId, gameId);
    announceLobbyState();
  });

  socket.on("leaveGame", () => {
    matchmakingLobby.leaveGame(clientId);
    announceLobbyState();
  });

  socket.on("readInviteCode", (onAnswer: unknown) => {
    if (typeof onAnswer !== "function") return;
    account.readInviteCode().then(
      (inviteCode) => onAnswer(inviteCode ?? null),
      (error: unknown) => {
        console.error("Could not read an invite.", error);
        onAnswer(null);
      },
    );
  });

  socket.on("acceptInvite", async (value: unknown, onAnswer: unknown) => {
    const inviteCode = readText(value, inviteCodeMaximumLength);
    const outcome = inviteCode === undefined ? "not-found" : await followInvite(inviteCode);
    if (typeof onAnswer === "function") onAnswer(outcome);
  });

  async function followInvite(inviteCode: string): Promise<InviteOutcome> {
    try {
      const inviterId = await account.findInviterId(inviteCode);
      if (inviterId === undefined || inviterId === clientId) return "not-found";
      const isSeated = matchmakingLobby.followInviter(clientId, inviterId);
      recordStep("invite-accepted", isSeated ? "seated" : "waiting");
      announceLobbyState();
      return isSeated ? "seated" : "waiting";
    } catch (error: unknown) {
      console.error("Could not follow an invite.", error);
      return "not-found";
    }
  }

  socket.on("setLearning", (isLearning: unknown) => {
    if (typeof isLearning !== "boolean") return;
    matchmakingLobby.setLearning(clientId, isLearning);
    announceLobbyState();
  });

  socket.on("chooseFighterModels", (value: unknown) => {
    const fighterModels = fighterModelChoices.find((choice) => choice === value);
    if (fighterModels === undefined) return;
    matchmakingLobby.chooseFighterModels(clientId, fighterModels);
    announceLobbyState();
  });

  socket.on("chooseGameMode", (value: unknown) => {
    const gameMode = gameModes.find((mode) => mode === value);
    if (gameMode === undefined) return;
    matchmakingLobby.chooseGameMode(clientId, gameMode);
    announceLobbyState();
  });

  socket.on("startGame", () => {
    const game = matchmakingLobby.startGame(clientId);
    if (game === undefined) return;
    recordStep("game-started", `${game.players.length} players, ${game.gameMode}`);
    // The players hear about their game first, so they never see a lobby that has lost it.
    void activeGames.startGame(
      game.id,
      game.creator.id,
      game.players,
      game.fighterModels,
      game.gameMode,
    );
    announceLobbyState();
  });

  socket.on("sendGlobalChatMessage", (value: unknown) => {
    const message = readText(value, textLengthLimits.chatMessage);
    const player = matchmakingLobby.findPlayer(clientId);
    if (message === undefined || player === undefined) return;
    clientSockets.emit("globalChatMessageSent", {
      id: crypto.randomUUID(),
      playerName: player.name,
      message,
    });
  });

  whenClientHasGone(socket, clientSockets, clientId, secondsToReconnect, () => {
    matchmakingLobby.leave(clientId);
    // Their game may have started after they had already lost their connection.
    activeGames.disconnect(clientId);
    announceLobbyState();
  });
}
