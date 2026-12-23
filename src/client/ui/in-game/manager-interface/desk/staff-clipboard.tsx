import type { Employee } from "@/shared-types/game/employee";
import { useOffice } from "../office-context";
import { deskPictures } from "../pictures/office-pictures";
import { usePageTurns } from "../use-page-turns";
import { DeskObject } from "./desk-object";
import deskStyles from "./desk.module.scss";
import styles from "./object-face.module.scss";

// As many as there are printed lines.
const namesPerPage = 13;

export function StaffClipboard() {
  const { employees } = useOffice().gameView.office;

  return (
    <DeskObject
      image={deskPictures.staffClipboard}
      className={deskStyles.staffClipboard}
      label={`Staff (${employees.length})`}
      page={{ name: "staff" }}
    >
      <div className={styles.face}>
        <StaffNames />
      </div>
    </DeskObject>
  );
}

// Who works for you and what they do, written by hand. With nobody, the page is blank. In the hand
// each name opens that person.
export function StaffNames({ isHeldUp = false }: { isHeldUp?: boolean }) {
  const { gameView, openPage } = useOffice();
  const { shownItems, pageNumber, pageCount, turnPage } = usePageTurns(
    "clipboard",
    gameView.office.employees,
    namesPerPage,
  );

  return (
    <>
      <ul className={styles.staffNames} aria-label="Staff">
        {shownItems.map((employee) => (
          <li key={employee.id}>
            {isHeldUp ? (
              <button
                type="button"
                className={styles.staffLine}
                onClick={() => openPage({ name: "professional", professionalId: employee.id })}
              >
                <StaffLine employee={employee} />
              </button>
            ) : (
              <span className={styles.staffLine}>
                <StaffLine employee={employee} />
              </span>
            )}
          </li>
        ))}
      </ul>
      {isHeldUp && pageCount > 1 && (
        <button type="button" className={styles.turnClipboardPage} onClick={turnPage}>
          Turn page {pageNumber}/{pageCount} ›
        </button>
      )}
    </>
  );
}

function StaffLine({ employee: { name, profession, actionPoints } }: { employee: Employee }) {
  return (
    <>
      <span className={styles.staffName}>{name}</span>
      <span>
        <span className="visually-hidden">, </span>
        {profession}
        <span className="visually-hidden">
          , {actionPoints} {actionPoints === 1 ? "action" : "actions"} left
        </span>
      </span>
    </>
  );
}
