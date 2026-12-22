import { useRef, useState } from "react";
import { createRandomId } from "@/client/server-communications/create-random-id";
import { betSizeLabels } from "@/shared-game-rules/betting-rules";
import type { Bet, ManagerDecision } from "@/shared-types/game/manager-command";
import { useOffice } from "./office-context";

type BetRequest = { bet: Bet | null; description: string };

export type Betting = {
  // The size being placed or cancelled, until the server answers.
  changingBet: Bet | null;
  statusText: string;
  refusal: string;
  pressBet(bet: Bet): void;
};

export function isSameBet(first: Bet | null, second: Bet | null): boolean {
  if (first === null || second === null) return false;
  return first.fighterId === second.fighterId && first.size === second.size;
}

// Sends bets without ever holding up the next press. The accepted bet is always the one in the game
// view: what is on its way, or was refused, is only ever described.
export function useBetting(): Betting {
  const { gameView, sendDecision } = useOffice();
  const acceptedBet = gameView.office.bet;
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
    void send({ kind: "remove-bet" }, { bet: null, description: "Cancelling your bet" });
  }

  // Pressing the accepted bet cancels it, unless a change is on its way: then it means "go back".
  function pressBet(bet: Bet): void {
    const request = latestRequest.current;
    const isAccepted = isSameBet(bet, acceptedBet);
    if (request === null) {
      if (isAccepted) cancelBet();
      else placeBet(bet);
      return;
    }
    const isAlreadyOnItsWay = request.bet === null ? isAccepted : isSameBet(bet, request.bet);
    if (!isAlreadyOnItsWay) placeBet(bet);
  }

  return {
    changingBet: pendingRequest === null ? null : (pendingRequest.bet ?? acceptedBet),
    statusText: pendingRequest === null ? "" : `${pendingRequest.description}…`,
    refusal,
    pressBet,
  };
}
