import { createContext, useContext } from "react";
import type { CommandAnswer, ManagerDecision } from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { OfficePage } from "./office-page";
import type { PaperWithPages } from "./use-page-turns";

export type Office = {
  gameView: PlayerGameView;
  openPage(page: OfficePage): void;
  // What is open over the office, so that nothing is on the desk and in the hand at once.
  openPageNames: OfficePage["name"][];
  // Which page each paper is turned to, counting from 0.
  turnedPages: Record<PaperWithPages, number>;
  turnToPage(paper: PaperWithPages, pageIndex: number): void;
  // Returns to the previous page, or to the office, and says what happened there.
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
