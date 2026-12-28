import type { FighterModelChoice } from "../game/fighter-look";
import type { GameRoster, Player } from "../player";

export type GameBeingCreated = GameRoster & {
  id: string;
  // Chosen by the host.
  fighterModels: FighterModelChoice;
};

export type LobbyState = {
  onlinePlayers: Player[];
  gamesBeingCreated: GameBeingCreated[];
  // The game that each display has joined, so a game with two displays is here twice.
  gameIdsOnDisplays: string[];
};
