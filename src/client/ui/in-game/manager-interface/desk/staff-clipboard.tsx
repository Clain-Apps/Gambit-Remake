import { useOffice } from "../office-context";
import { deskPictures } from "../pictures/office-pictures";
import { RoleSymbol } from "../role-symbol";
import { usePageTurns } from "../use-page-turns";
import { DeskObject } from "./desk-object";
import styles from "./desk.module.scss";

const linesOnPage = 4;

// Who works for you, what they do, and whether they still have time this week.
export function StaffClipboard() {
  const { gameView, openPage } = useOffice();
  const { employees } = gameView.office;
  // Turning the page takes up a line of its own.
  const employeesPerPage = employees.length > linesOnPage ? linesOnPage - 1 : linesOnPage;
  const { shownItems, pageNumber, pageCount, turnPage } = usePageTurns(employees, employeesPerPage);

  return (
    <DeskObject
      image={deskPictures.staffClipboard}
      className={styles.staffClipboard}
      label={`Staff (${employees.length})`}
      onOpen={() => openPage({ name: "staff" })}
    >
      {employees.length === 0 && <p className={styles.noStaff}>Nobody yet</p>}
      <ul className={styles.staffList} aria-label="Staff">
        {shownItems.map(({ id, name, profession, actionPoints }) => (
          <li key={id}>
            <button
              type="button"
              className={styles.staffLine}
              aria-label={`${name}, ${profession}, ${actionPoints} ${actionPoints === 1 ? "action" : "actions"} left`}
              onClick={() => openPage({ name: "professional", professionalId: id })}
            >
              <RoleSymbol role={profession} className={styles.roleSymbol} />
              <span className={styles.staffName}>{name}</span>
              <span className={styles.actionPoints} data-none-left={actionPoints === 0}>
                {actionPoints}
              </span>
            </button>
          </li>
        ))}
        {pageCount > 1 && (
          <li>
            <button type="button" className={styles.turnPage} onClick={() => turnPage()}>
              Turn page {pageNumber}/{pageCount} ›
            </button>
          </li>
        )}
      </ul>
    </DeskObject>
  );
}
