import { useRef, useState } from "react";
import { createRandomId } from "@/client/server-communications/create-random-id";
import { betSizeLabels } from "@/shared-game-rules/betting-rules";
import type { Bet, ManagerDecision } from "@/shared-types/game/manager-command";
import { useOffice } from "./office-context";

type BetRequest = { bet: Bet | null; description: string };

// Sends bets without ever holding up the next press. The accepted bet is always the one in the game
// view: what is on its way, or was refused, is only ever described.
export function useBetting() {
  const { gameView, sendDecision } = useOffice();
  const [pendingRequest, setPendingRequest] = useState<BetRequest | null>(null);
  const [refusal, setRefusal] = useState("");
  // Known at once, unlike the state, so a second press in the same instant is noticed.
  const latestRequest = useRef<BetRequest | null>(null);

  async function send(decision: ManagerDecision, request: BetRequest): Promise<void> {
    latestRequest.current = request;
    setPendingRequest(request);
    setRefusal("");
    const answer = await sendDecision(decision, createRandomId());
    // After several quick presses, only the last one is still of interest.
    if (latestRequest.current !== request) return;
    latestRequest.current = null;
    setPendingRequest(null);
    if (!answer.isAccepted) setRefusal(`${request.description} was not accepted. ${answer.reason}`);
  }

  function placeBet(bet: Bet): void {
    const fighter = gameView.weekFighters.find(({ id }) => id === bet.fighterId);
    const description = `${betSizeLabels[bet.size]} on ${fighter?.name}`;
    void send({ kind: "place-bet", ...bet }, { bet, description });
  }

  function cancelBet(): void {
    const isAlreadyCancelling =
      latestRequest.current !== null && latestRequest.current.bet === null;
    if (isAlreadyCancelling) return;
    void send({ kind: "remove-bet" }, { bet: null, description: "Cancelling your bet" });
  }

  return {
    pendingBet: pendingRequest?.bet ?? null,
    statusText: pendingRequest === null ? "" : `${pendingRequest.description}…`,
    refusal,
    placeBet,
    cancelBet,
  };
}
