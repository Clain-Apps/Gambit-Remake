import { maximumWeeklyPay } from "@/shared-game-rules/explain-order-block";
import type { RequestedContract } from "@/shared-types/game/contract";
import { countWeeks } from "../contract-text";
import styles from "./ability-card.module.scss";

// What a candidate asks for, and what you offer instead. The length of the contract is theirs to set.
export function WeeklyOffer({
  requestedContract,
  weeklyPayText,
  isDisabled,
  onChange,
}: {
  requestedContract: RequestedContract;
  weeklyPayText: string;
  isDisabled: boolean;
  onChange(weeklyPayText: string): void;
}) {
  const weeklyPay = Math.round(Number(weeklyPayText)) || 0;

  function changeBy(dollars: number): void {
    onChange(String(Math.min(maximumWeeklyPay, Math.max(1, weeklyPay + dollars))));
  }

  return (
    <section className={styles.offer}>
      <p>
        Asks ${requestedContract.weeklyPay}/week · {countWeeks(requestedContract.numberOfWeeks)}
      </p>
      <div className={styles.offerRow}>
        <label htmlFor="weekly-offer">Weekly offer</label>
        <div className={styles.offerControls}>
          <button
            type="button"
            aria-label="Offer $1 less"
            disabled={isDisabled || weeklyPay <= 1}
            onClick={() => changeBy(-1)}
          >
            −
          </button>
          <span className={styles.offerAmount}>
            <span aria-hidden="true">$</span>
            <input
              id="weekly-offer"
              type="number"
              inputMode="numeric"
              min={1}
              max={maximumWeeklyPay}
              step={1}
              value={weeklyPayText}
              disabled={isDisabled}
              onChange={(event) => onChange(event.target.value)}
            />
          </span>
          <button
            type="button"
            aria-label="Offer $1 more"
            disabled={isDisabled || weeklyPay >= maximumWeeklyPay}
            onClick={() => changeBy(1)}
          >
            +
          </button>
        </div>
      </div>
    </section>
  );
}
