import { writeMoney } from "@/client/ui/in-game/write-money";
import { betSizeLabels } from "@/shared-game-rules/betting-rules";
import type { FightMoney, SettledBet } from "@/shared-types/game/fight-money";
import styles from "./fight-arena.module.scss";

// What the fight cost you, what it paid, and what you have now.
export function MoneyResults({ fightMoney }: { fightMoney: FightMoney }) {
  const { bet, prize, cutFromRivals, fightBonus, moneyAfterwards } = fightMoney;
  const spent = bet?.stake ?? 0;
  const paid = bet?.paid ?? 0;
  const change = paid + (prize?.amount ?? 0) + cutFromRivals - spent;

  return (
    <div className={styles.moneyResults}>
      <h2>Your money</h2>
      <p>{describeBet(bet)}</p>
      {(bet?.managersCut ?? 0) > 0 && (
        <p>
          {bet?.fighterName}&rsquo;s manager took a cut of {writeMoney(bet?.managersCut ?? 0)}.
        </p>
      )}
      {fightBonus > 0 && (prize !== null || bet?.outcome === "won") && (
        <p>The fighters&rsquo; publicity made this fight pay {fightBonus}% more.</p>
      )}
      <dl>
        {spent > 0 && (
          <>
            <MoneyRow label="You spent" amount={spent} />
            <MoneyRow label={bet?.outcome === "drawn" ? "You got back" : "You won"} amount={paid} />
          </>
        )}
        {prize !== null && (
          <MoneyRow label={`Prize for managing ${prize.fighterName}`} amount={prize.amount} />
        )}
        {cutFromRivals > 0 && <MoneyRow label="Your cut of rivals’ bets" amount={cutFromRivals} />}
        {change !== 0 && (
          <MoneyRow
            label={change > 0 ? "Total profit" : "Total loss"}
            amount={Math.abs(change)}
            tone={change > 0 ? "profit" : "loss"}
          />
        )}
        <MoneyRow label="You now have" amount={moneyAfterwards} tone="total" />
      </dl>
    </div>
  );
}

function MoneyRow({
  label,
  amount,
  tone,
}: {
  label: string;
  amount: number;
  tone?: "profit" | "loss" | "total";
}) {
  return (
    <div data-tone={tone}>
      <dt>{label}</dt>
      <dd>{writeMoney(amount)}</dd>
    </div>
  );
}

function describeBet(bet: SettledBet | null): string {
  if (bet === null) return "You did not bet on this fight.";
  const name = `${betSizeLabels[bet.size].toLowerCase()} bet on ${bet.fighterName}`;
  switch (bet.outcome) {
    case "won":
      return `Your ${name} won!`;
    case "lost":
      return `Your ${name} lost.`;
    case "drawn":
      return `The fight was a draw, so you got most of your ${name} back.`;
    case "not-counted":
      return `Your ${name} did not count, because you had no money to stake.`;
  }
}
