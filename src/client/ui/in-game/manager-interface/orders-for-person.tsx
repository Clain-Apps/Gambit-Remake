import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import type { Order } from "@/shared-types/game/order";
import styles from "./person-card.module.scss";

// This week's orders that involve the person on the card.
export function OrdersForPerson({
  orders,
  describeOther,
}: {
  orders: Order[];
  // The other side of the order: who carries it out, or who it is aimed at.
  describeOther(order: Order): string;
}) {
  if (orders.length === 0) return null;
  return (
    <section className={styles.details}>
      <h3>Orders this week</h3>
      <ul className={styles.detailList}>
        {orders.map((order) => (
          <li key={order.id}>
            {abilityDefinitions[order.abilityName].label}
            {describeOther(order)} ({order.isResolved ? "done" : "waiting"})
          </li>
        ))}
      </ul>
    </section>
  );
}
