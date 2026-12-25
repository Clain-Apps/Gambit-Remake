import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { RivalRecord } from "@/shared-types/game/manager-office";
import { useOffice } from "../office-context";
import styles from "./business-cards.module.scss";
import deskStyles from "./desk.module.scss";

const mostCardsOnDesk = 3;

// The rivals' business cards, dropped on the desk. Each one opens that rival. More than there is room
// for make a pile, which is spread out when it is picked up.
export function BusinessCards() {
  const { gameView, openPage } = useOffice();
  const { rivals } = gameView.office;
  if (rivals.length === 0) return null;

  if (rivals.length > mostCardsOnDesk) {
    return (
      <button
        type="button"
        className={`${deskStyles.deskObject} ${deskStyles.businessCards} ${styles.pile}`}
        aria-label={`Other Managers (${rivals.length})`}
        onClick={() => openPage({ name: "other-managers" })}
      >
        {rivals.slice(0, mostCardsOnDesk).map((rival) => (
          <span key={rival.id} className={styles.card}>
            <CardFace rival={rival} />
          </span>
        ))}
        <span className={styles.count}>{rivals.length} managers</span>
      </button>
    );
  }
  return (
    <ul
      className={`${deskStyles.deskObject} ${deskStyles.businessCards} ${styles.dropped}`}
      aria-label="Other managers"
    >
      {rivals.map((rival) => (
        <li key={rival.id}>
          <BusinessCard rival={rival} />
        </li>
      ))}
    </ul>
  );
}

export function BusinessCard({ rival }: { rival: RivalRecord }) {
  const { openPage } = useOffice();
  return (
    <button
      type="button"
      className={styles.card}
      onClick={() => openPage({ name: "rival", rivalId: rival.id })}
    >
      <CardFace rival={rival} />
    </button>
  );
}

function CardFace({ rival: { name, portrait, hasGivenUp } }: { rival: RivalRecord }) {
  return (
    <span className={styles.face}>
      <Portrait portrait={portrait} name={name} className={styles.portrait} />
      <span className={styles.words}>
        <span className={styles.name} data-crossed-out={hasGivenUp || undefined}>
          {name}
        </span>
        <span className={styles.title}>{hasGivenUp ? "Retired" : "Fight manager"}</span>
      </span>
    </span>
  );
}
