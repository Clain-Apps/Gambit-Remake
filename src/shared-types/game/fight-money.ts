import type { Bet } from "./manager-command";

export type SettledBet = Bet & {
  fighterName: string;
  // Without any money left there was nothing to stake, so the bet did not count.
  outcome: "won" | "lost" | "drawn" | "not-counted";
  stake: number;
  // Everything that came back, with the stake in it.
  paid: number;
  // What the manager of the winner took first, when that is a rival.
  managersCut: number;
};

// What this week's fight did to one manager's money.
export type FightMoney = {
  bet: SettledBet | null;
  // For managing the winner, with or without a bet.
  prize: { fighterName: string; amount: number } | null;
  // Their share of what rivals won on their fighter.
  cutFromRivals: number;
  // How much more everything paid because of the publicity of the fighters, in percent.
  fightBonus: number;
  // What they had once it was all settled.
  moneyAfterwards: number;
};
