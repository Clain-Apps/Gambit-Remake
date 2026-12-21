import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { PersonReference } from "@/shared-types/game/activity";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { findPageForPerson } from "./office-page";

// A name that opens that person's record, or plain text when there is no record to open. Pass the
// portrait to show their face with the name, unless it is already beside it.
export function PersonButton({
  kind,
  id,
  name,
  portrait,
  className = "",
}: Omit<PersonReference, "portrait"> &
  Partial<Pick<PersonReference, "portrait">> & { className?: string }) {
  const { gameView, openPage } = useOffice();
  const page = findPageForPerson(gameView, { kind, id });
  const contents = (
    <>
      {portrait !== undefined && (
        <Portrait portrait={portrait} name={name} className={styles.personFace} />
      )}
      {name}
    </>
  );

  if (page === undefined)
    return <span className={`${styles.person} ${className}`}>{contents}</span>;
  return (
    <button
      type="button"
      className={`${styles.personButton} ${className}`}
      onClick={() => openPage(page)}
    >
      {contents}
    </button>
  );
}
