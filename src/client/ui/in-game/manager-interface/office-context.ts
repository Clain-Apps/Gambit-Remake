import { createContext, useContext } from "react";
import type { CommandAnswer, ManagerDecision } from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { OfficePage } from "./office-page";

export type Office = {
  gameView: PlayerGameView;
  openPage(page: OfficePage): void;
  // Returns to the previous page, or to this week's fight, and says what happened there.
  goBack(notice?: string): void;
  // Use the same request id when sending the same decision again.
  sendDecision(decision: ManagerDecision, requestId: string): Promise<CommandAnswer>;
};

export const OfficeContext = createContext<Office | null>(null);

export function useOffice(): Office {
  const office = useContext(OfficeContext);
  if (office === null) throw new Error("This can only be shown inside the manager interface.");
  return office;
}
