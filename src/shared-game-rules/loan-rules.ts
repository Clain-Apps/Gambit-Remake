import type { ManagerOffice } from "@/shared-types/game/manager-office";

export const loanRules = {
  maximumDebt: 500,
  weeklyInterestPercentage: 10,
  minimumWeeklyPayment: 50,
  missedWeeksUntilViolence: 2,
  statLostToViolence: 2,
};

export function calculateMaximumLoan({ loan }: Pick<ManagerOffice, "loan">): number {
  return Math.max(0, loanRules.maximumDebt - (loan?.debt ?? 0));
}

export function calculateMaximumRepayment({
  loan,
  money,
}: Pick<ManagerOffice, "loan" | "money">): number {
  return Math.max(0, Math.min(loan?.debt ?? 0, money));
}

export function explainLoanBlock(
  office: Pick<ManagerOffice, "loan">,
  amount: number,
): string | null {
  if (!Number.isInteger(amount) || amount < 1) return "Enter a whole number of dollars.";
  const maximumLoan = calculateMaximumLoan(office);
  if (maximumLoan === 0) {
    return `You already owe the limit of $${loanRules.maximumDebt}.`;
  }
  if (amount > maximumLoan) {
    return `The loan shark lets you owe at most $${loanRules.maximumDebt}, so you can borrow up to $${maximumLoan}.`;
  }
  return null;
}

export function explainRepaymentBlock(
  office: Pick<ManagerOffice, "loan" | "money">,
  amount: number,
): string | null {
  if (!Number.isInteger(amount) || amount < 1) return "Enter a whole number of dollars.";
  if (office.loan === null || office.loan.debt === 0) return "You do not owe anything.";
  if (amount > office.loan.debt) return `You only owe $${office.loan.debt}.`;
  if (amount > office.money) return `You only have $${office.money}.`;
  return null;
}
