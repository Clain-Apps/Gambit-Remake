import { useRef, useState, type FormEvent } from "react";
import { createRandomId } from "@/client/server-communications/create-random-id";
import { GamePicture } from "@/client/ui/game-picture";
import {
  calculateMaximumLoan,
  calculateMaximumRepayment,
  explainLoanBlock,
  explainRepaymentBlock,
  loanRules,
} from "@/shared-game-rules/loan-rules";
import type { Loan } from "@/shared-types/game/manager-office";
import styles from "./loan-shark-page.module.scss";
import sharedStyles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { lenderPictures } from "./pictures/office-pictures";

const {
  maximumDebt,
  weeklyInterestPercentage,
  minimumWeeklyPayment,
  missedWeeksUntilViolence,
  statLostToViolence,
} = loanRules;

type LenderMood = keyof typeof lenderPictures;

export function LoanSharkPage() {
  const { office } = useOffice().gameView;
  const loan = office.loan !== null && office.loan.debt > 0 ? office.loan : null;
  const mood = readMood(loan);

  return (
    <>
      <header className={sharedStyles.cardHeader}>
        <PageTitle>Loan Shark</PageTitle>
      </header>
      <div className={styles.lender}>
        <GamePicture image={lenderPictures[mood]} className={styles.portrait} />
        <p>“{chooseWords(loan, mood)}”</p>
      </div>
      <ul className={styles.numbers}>
        {listNumbers(loan, calculateMaximumLoan(office)).map((words) => (
          <li key={words}>{words}</li>
        ))}
      </ul>

      <div className={styles.terms}>
        {loan !== null && <p>{describeWeekEnd(loan)}</p>}
        <p>
          I add {weeklyInterestPercentage}% to what you owe at the end of each week, the first one
          too. First week, no payment. After that, I want at least ${minimumWeeklyPayment} a week.
        </p>
        <p>Borrow more and it counts against what you&rsquo;ve paid me this week.</p>
        <p className={styles.threat}>
          Miss {missedWeeksUntilViolence === 2 ? "twice" : `${missedWeeksUntilViolence} times`} in a
          row and one of your fighters loses {statLostToViolence} points for good. Strength, fitness
          or intelligence. Every week you keep me waiting.
        </p>
      </div>

      <BorrowOrRepay isIndebted={loan !== null} />
    </>
  );
}

function readMood(loan: Loan | null): LenderMood {
  if (loan === null || loan.weeksOverdue === 0) return "friendly";
  return loan.weeksOverdue >= missedWeeksUntilViolence ? "furious" : "impatient";
}

function hasPaidThisWeek({ paidBackThisWeek }: Loan): boolean {
  return paidBackThisWeek >= minimumWeeklyPayment;
}

function chooseWords(loan: Loan | null, mood: LenderMood): string {
  if (loan !== null && hasPaidThisWeek(loan)) {
    return mood === "friendly"
      ? "That’s this week’s money. Pleasure doing business."
      : "That’s this week covered. Don’t keep me waiting again.";
  }
  switch (mood) {
    case "friendly":
      return loan === null
        ? "Hey, buddy. Need a little breathing room? I can help with that."
        : "Hey, buddy. Enjoying the breathing room?";
    case "impatient":
      return "I kept my end. Where’s yours?";
    case "furious":
      return "I gave you time. Now your fighters pay.";
  }
}

function listNumbers(loan: Loan | null, creditLeft: number): string[] {
  if (loan === null) {
    return [
      `$${maximumDebt} limit`,
      `${weeklyInterestPercentage}% weekly`,
      `$${minimumWeeklyPayment} minimum`,
    ];
  }
  return [`You owe $${loan.debt}`, `$${countStillDue(loan)} due`, `$${creditLeft} credit left`];
}

function countStillDue(loan: Loan): number {
  if (loan.isNew) return 0;
  return Math.min(loan.debt, Math.max(0, minimumWeeklyPayment - loan.paidBackThisWeek));
}

function describeWeekEnd(loan: Loan): string {
  const interest = Math.round((loan.debt * weeklyInterestPercentage) / 100);
  const stillDue = countStillDue(loan);
  const payment = loan.isNew
    ? "Nothing to pay this week."
    : stillDue > 0
      ? `You still have $${stillDue} to pay this week.`
      : "You’re square for this week.";
  return `${payment} When it ends, I add $${interest} interest.`;
}

type MoneyDecision = "borrow-money" | "repay-loan";

// Borrowing alone while nothing is owed. After that paying back comes first, and borrowing more is
// there while there is credit left.
function BorrowOrRepay({ isIndebted }: { isIndebted: boolean }) {
  const { office } = useOffice().gameView;
  const [chosenKind, setChosenKind] = useState<MoneyDecision>("repay-loan");
  const [result, setResult] = useState("");
  const maximumLoan = calculateMaximumLoan(office);
  const kind =
    isIndebted && (chosenKind === "repay-loan" || maximumLoan === 0)
      ? "repay-loan"
      : "borrow-money";
  const minimumLeft = office.loan === null ? 0 : countStillDue(office.loan);

  return (
    <div className={styles.dealing}>
      {isIndebted && maximumLoan > 0 && (
        <div className={styles.choice} role="group" aria-label="Pay back or borrow">
          <button
            type="button"
            aria-pressed={kind === "repay-loan"}
            onClick={() => setChosenKind("repay-loan")}
          >
            Pay back
          </button>
          <button
            type="button"
            aria-pressed={kind === "borrow-money"}
            onClick={() => setChosenKind("borrow-money")}
          >
            Borrow more
          </button>
        </div>
      )}
      {kind === "borrow-money" ? (
        <MoneyForm
          key={kind}
          kind={kind}
          label="Borrow"
          suggestedAmount={100}
          maximumAmount={maximumLoan}
          explainBlock={(amount) => explainLoanBlock(office, amount)}
          onAccepted={setResult}
        />
      ) : (
        <MoneyForm
          key={kind}
          kind={kind}
          label="Pay back"
          suggestedAmount={minimumLeft > 0 ? minimumLeft : minimumWeeklyPayment}
          maximumAmount={calculateMaximumRepayment(office)}
          explainBlock={(amount) => explainRepaymentBlock(office, amount)}
          onAccepted={setResult}
        />
      )}
      <p role="status" className={styles.result}>
        {result}
      </p>
    </div>
  );
}

const amountStep = 50;

function MoneyForm({
  kind,
  label,
  suggestedAmount,
  maximumAmount,
  explainBlock,
  onAccepted,
}: {
  kind: MoneyDecision;
  label: string;
  suggestedAmount: number;
  maximumAmount: number;
  explainBlock(amount: number): string | null;
  onAccepted(result: string): void;
}) {
  const { gameView, sendDecision } = useOffice();
  // Undefined until the player changes it, so that it follows what is owed.
  const [typedAmount, setTypedAmount] = useState<string>();
  const [requestId, setRequestId] = useState(createRandomId);
  const [isSending, setIsSending] = useState(false);
  // Known at once, unlike the state, so a second press in the same instant does nothing.
  const isWaitingForAnswer = useRef(false);
  const [problem, setProblem] = useState("");

  const amountText = typedAmount ?? String(Math.min(suggestedAmount, maximumAmount));
  const amount = Number(amountText);
  const isUnavailable = gameView.office.hasGivenUp || isSending || maximumAmount === 0;

  function changeAmount(newAmountText: string): void {
    setTypedAmount(newAmountText);
    setProblem("");
    onAccepted("");
  }

  function addToAmount(change: number): void {
    const newAmount = (Number.isFinite(amount) ? Math.floor(amount) : 0) + change;
    changeAmount(String(Math.max(1, Math.min(maximumAmount, newAmount))));
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (isWaitingForAnswer.current) return;
    onAccepted("");
    const block = explainBlock(amount);
    if (block !== null) {
      setProblem(block);
      return;
    }
    isWaitingForAnswer.current = true;
    setIsSending(true);
    const answer = await sendDecision({ kind, amount }, requestId);
    isWaitingForAnswer.current = false;
    setIsSending(false);
    if (!answer.isAccepted) {
      setProblem(answer.reason);
      return;
    }
    setProblem("");
    setTypedAmount(undefined);
    setRequestId(createRandomId());
    onAccepted(kind === "borrow-money" ? `You borrowed $${amount}.` : `You paid back $${amount}.`);
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate>
      <div className={styles.amountRow}>
        <label htmlFor={`amount-${kind}`}>
          {label === "Borrow" ? "Borrow amount" : "Payment"}
          <span>up to ${maximumAmount}</span>
        </label>
        <div className={styles.amount}>
          <button
            type="button"
            aria-label={`$${amountStep} less`}
            disabled={isUnavailable || amount <= 1}
            onClick={() => addToAmount(-amountStep)}
          >
            −
          </button>
          <span aria-hidden="true">$</span>
          <input
            id={`amount-${kind}`}
            type="number"
            inputMode="numeric"
            min={1}
            max={maximumAmount}
            step={1}
            value={amountText}
            disabled={isUnavailable}
            onChange={(event) => changeAmount(event.target.value)}
          />
          <button
            type="button"
            aria-label={`$${amountStep} more`}
            disabled={isUnavailable || amount >= maximumAmount}
            onClick={() => addToAmount(amountStep)}
          >
            +
          </button>
        </div>
      </div>
      {problem !== "" && <p role="alert">{problem}</p>}
      {maximumAmount === 0 && kind === "repay-loan" && <p>You have no money to pay with.</p>}
      <button type="submit" disabled={isUnavailable}>
        {isSending ? "Sending…" : `${label} $${amountText || 0}`}
      </button>
    </form>
  );
}
