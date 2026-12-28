import { chooseBodyForStats } from "@/shared-game-rules/fighter-physique";
import { loanRules } from "@/shared-game-rules/loan-rules";
import { pickOne } from "../chance";
import { listFightersOfManager } from "../find-in-game";
import type { GameState, Manager } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";

// The end of a week with a loan: interest, then the minimum payment is checked.
export function updateLoan(gameState: GameState, manager: Manager): void {
  const { loan } = manager;
  if (loan === null) return;
  if (loan.debt === 0) {
    manager.loan = null;
    return;
  }

  const interest = Math.round((loan.debt * loanRules.weeklyInterestPercentage) / 100);
  loan.debt += interest;
  recordActivity(gameState, manager, {
    kind: "money",
    topic: "loan",
    subject: `Loan interest $${interest}`,
    message: `The loan shark added $${interest} interest. You now owe $${loan.debt}.`,
  });

  const isPaymentMade = loan.isNew || loan.paidBackThisWeek >= loanRules.minimumWeeklyPayment;
  loan.weeksOverdue = isPaymentMade ? 0 : loan.weeksOverdue + 1;
  loan.isNew = false;
  loan.paidBackThisWeek = 0;

  if (loan.weeksOverdue >= loanRules.missedWeeksUntilViolence) {
    hurtOneFighter(gameState, manager);
  } else if (loan.weeksOverdue > 0) {
    recordActivity(gameState, manager, {
      kind: "warning",
      topic: "loan",
      subject: "Missed payment",
      alert: "lender-threat",
      message: `You missed the loan shark's minimum payment of $${loanRules.minimumWeeklyPayment}. He is becoming impatient.`,
    });
  }
}

function hurtOneFighter(gameState: GameState, manager: Manager): void {
  const { statLostToViolence } = loanRules;
  const fighter = pickOne(listFightersOfManager(gameState, manager.id));
  const stat =
    fighter &&
    pickOne(
      (["strength", "fitness", "intelligence"] as const).filter(
        (name) => fighter[name] >= statLostToViolence,
      ),
    );
  if (fighter === undefined || stat === undefined) {
    recordActivity(gameState, manager, {
      kind: "warning",
      topic: "loan",
      subject: "Missed payment",
      alert: "lender-violence",
      message: "You missed the loan shark's minimum payment again. He found no fighter to hurt.",
    });
    return;
  }
  fighter[stat] -= statLostToViolence;
  // A changed body shows, to every player.
  fighter.portrait = { ...fighter.portrait, body: chooseBodyForStats(fighter) };
  recordActivity(gameState, manager, {
    kind: "warning",
    topic: "loan",
    subject: `Lender hurt ${fighter.name}`,
    alert: "lender-violence",
    message: `You did not pay the loan shark, so he hurt ${fighter.name}, who lost ${statLostToViolence} ${stat} for good.`,
    people: [referToFighter(fighter)],
  });
}
