import { useRef, useState, type FormEvent } from "react";
import { createRandomId } from "@/client/server-communications/create-random-id";
import { GamePicture } from "@/client/ui/game-picture";
import { loanSharkPortrait } from "@/client/ui/in-game/portraits/portrait-pictures";
import {
  calculateMaximumLoan,
  calculateMaximumRepayment,
  explainLoanBlock,
  explainRepaymentBlock,
  loanRules,
} from "@/shared-game-rules/loan-rules";
import type { ManagerOffice } from "@/shared-types/game/manager-office";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { loanAgreementPicture, sharkPicture } from "./pictures/office-pictures";

const { maximumDebt, weeklyInterestPercentage, minimumWeeklyPayment, missedWeeksUntilViolence } =
  loanRules;

export function LoanSharkPage() {
  const { office } = useOffice().gameView;
  const { loan } = office;

  return (
    <>
      <div className={styles.caseFileHeader}>
        <span className={styles.caseFilePhoto}>
          <GamePicture image={loanSharkPortrait} />
        </span>
        <div>
          <PageTitle>Loan Shark</PageTitle>
          <GamePicture image={sharkPicture} className={styles.sharkEmblem} />
        </div>
      </div>
      <h3>His terms</h3>
      <ul>
        <li>You can owe at most ${maximumDebt}.</li>
        <li>{weeklyInterestPercentage}% interest is added at the end of every week.</li>
        <li>
          Pay back at least ${minimumWeeklyPayment} every week. The week you first borrow is
          excused. Borrowing more cancels out what you already paid that week.
        </li>
        <li>
          Miss a week and he gets impatient. Miss {missedWeeksUntilViolence} in a row, and every
          week after that, and he permanently takes {loanRules.statLostToViolence} strength, fitness
          or intelligence from one of your fighters.
        </li>
      </ul>

      {loan !== null && (
        <>
          <h3 className={styles.emblemHeading}>
            <GamePicture image={loanAgreementPicture} className={styles.emblem} />
            Your agreement
          </h3>
          <p>
            You owe <strong>${loan.debt}</strong>. {describeNextWeekEnd(office)}
          </p>
          {loan.weeksOverdue > 0 && <p>Missed payments in a row: {loan.weeksOverdue}.</p>}
        </>
      )}

      <MoneyForm
        label="Borrow"
        kind="borrow-money"
        maximumAmount={calculateMaximumLoan(office)}
        explainBlock={(amount) => explainLoanBlock(office, amount)}
      />
      {loan !== null && loan.debt > 0 && (
        <MoneyForm
          label="Pay back"
          kind="repay-loan"
          maximumAmount={calculateMaximumRepayment(office)}
          explainBlock={(amount) => explainRepaymentBlock(office, amount)}
        />
      )}
    </>
  );
}

function describeNextWeekEnd({ loan }: ManagerOffice): string {
  if (loan === null || loan.debt === 0) return "Nothing is due.";
  const interest = Math.round((loan.debt * weeklyInterestPercentage) / 100);
  const stillDue = minimumWeeklyPayment - loan.paidBackThisWeek;
  const payment = loan.isNew
    ? "No payment is due this week."
    : stillDue > 0
      ? `Pay $${stillDue} more this week to meet the minimum.`
      : "This week's minimum is paid.";
  return `${payment} $${interest} interest will be added when the week ends.`;
}

function MoneyForm({
  label,
  kind,
  maximumAmount,
  explainBlock,
}: {
  label: string;
  kind: "borrow-money" | "repay-loan";
  maximumAmount: number;
  explainBlock(amount: number): string | null;
}) {
  const { gameView, sendDecision } = useOffice();
  const [amountText, setAmountText] = useState("");
  const [requestId, setRequestId] = useState(createRandomId);
  const [isSending, setIsSending] = useState(false);
  // Known at once, unlike the state, so a second press in the same instant does nothing.
  const isWaitingForAnswer = useRef(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (isWaitingForAnswer.current) return;
    const amount = Number(amountText);
    const block = explainBlock(amount);
    if (block !== null) {
      setMessage(block);
      return;
    }
    isWaitingForAnswer.current = true;
    setIsSending(true);
    const answer = await sendDecision({ kind, amount }, requestId);
    isWaitingForAnswer.current = false;
    setIsSending(false);
    if (!answer.isAccepted) {
      setMessage(answer.reason);
      return;
    }
    setAmountText("");
    setRequestId(createRandomId());
    setMessage(`Done: ${label.toLowerCase()} $${amount}.`);
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate>
      <label>
        {label} (up to ${maximumAmount})
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={maximumAmount}
          step={1}
          value={amountText}
          onChange={(event) => setAmountText(event.target.value)}
        />
      </label>
      <button type="submit" disabled={gameView.office.hasGivenUp || isSending}>
        {isSending ? "Sending…" : label}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
