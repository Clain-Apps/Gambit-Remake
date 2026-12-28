import { gameContents } from "@/shared-game-rules/game-modes";
import { explainLoanBlock, explainRepaymentBlock } from "@/shared-game-rules/loan-rules";
import type { GameState, Manager } from "../game-state";
import { recordActivity } from "../record-activity";

export function borrowMoney(gameState: GameState, manager: Manager, amount: number): string | null {
  if (!gameContents[gameState.gameMode].hasLoanShark) return "That is not part of this game.";
  const refusal = explainLoanBlock(manager, amount);
  if (refusal !== null) return refusal;

  manager.money += amount;
  manager.loan =
    manager.loan === null
      ? { debt: amount, paidBackThisWeek: 0, isNew: true, weeksOverdue: 0 }
      : {
          ...manager.loan,
          debt: manager.loan.debt + amount,
          // Paying the minimum with freshly borrowed money does not count.
          paidBackThisWeek: manager.loan.paidBackThisWeek - amount,
        };
  recordActivity(gameState, manager, {
    kind: "money",
    topic: "loan",
    subject: "Loan taken",
    moneyChange: amount,
    message: `Borrowed $${amount} from the loan shark. You now owe $${manager.loan.debt}.`,
  });
  return null;
}

export function repayLoan(gameState: GameState, manager: Manager, amount: number): string | null {
  const refusal = explainRepaymentBlock(manager, amount);
  if (refusal !== null || manager.loan === null) return refusal;

  manager.money -= amount;
  manager.loan = {
    ...manager.loan,
    debt: manager.loan.debt - amount,
    paidBackThisWeek: manager.loan.paidBackThisWeek + amount,
  };
  recordActivity(gameState, manager, {
    kind: "money",
    topic: "loan",
    subject: "Loan repaid",
    moneyChange: -amount,
    message: `Paid the loan shark $${amount}. You now owe $${manager.loan.debt}.`,
  });
  return null;
}
