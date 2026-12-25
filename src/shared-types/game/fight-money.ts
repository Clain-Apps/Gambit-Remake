import type { Bet } from "./manager-command";

export type SettledBet = Bet & {
  fighterName: string;
  // Without any money left there was nothing to stake, so the bet did not count.
  outcome: "won" | "lost" | "drawn" | "not-counted";
  stake: number;
  // Everything that came back, with the stake in it.
  paid: number;
};

// What this week's fight did to one manager's money.
export type FightMoney = {
  bet: SettledBet | null;
  // For managing the winner, with or without a bet.
  prize: { fighterName: string; amount: number } | null;
  // How much of all that came from the publicity of their own fighter, who won.
  publicityBonus: number;
  // What they had once it was all settled.
  moneyAfterwards: number;
};
