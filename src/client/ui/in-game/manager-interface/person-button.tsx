import type { PersonReference } from "@/shared-types/game/activity";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { findPageForPerson } from "./office-page";

// A name that opens that person's record, or plain text when there is no record to open.
export function PersonButton({
  kind,
  id,
  name,
  className = "",
}: PersonReference & { className?: string }) {
  const { gameView, openPage } = useOffice();
  const page = findPageForPerson(gameView, { kind, id });
  if (page === undefined) return <span className={className}>{name}</span>;
  return (
    <button
      type="button"
      className={`${styles.personButton} ${className}`}
      onClick={() => openPage(page)}
    >
      {name}
    </button>
  );
}
