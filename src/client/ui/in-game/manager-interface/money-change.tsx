import styles from "./manager-interface.module.scss";

// Money in or out, with its sign, so that it does not rely on colour.
export function MoneyChange({ amount }: { amount: number }) {
  const isLoss = amount < 0;
  return (
    <span className={styles.moneyChange} data-loss={isLoss || undefined}>
      {isLoss ? "−" : "+"}${Math.abs(amount)}
    </span>
  );
}
