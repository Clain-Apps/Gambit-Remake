import { FightsThisWeekMark, InjuredMark } from "../fist-marks";
import { useOffice } from "../office-context";
import type { OfficePage } from "../office-page";
import { deskPictures } from "../pictures/office-pictures";
import { usePageTurns } from "../use-page-turns";
import { DeskObject } from "./desk-object";
import deskStyles from "./desk.module.scss";
import styles from "./object-face.module.scss";

// As many as there are printed lines.
const namesPerPage = 13;

type StaffMember = {
  id: string;
  name: string;
  job: string;
  // Fighters have none: they fight.
  actionPoints?: number;
  page: OfficePage;
};

export function StaffClipboard() {
  const staff = useStaff();

  return (
    <DeskObject
      image={deskPictures.staffClipboard}
      className={deskStyles.staffClipboard}
      label={`Staff (${staff.length})`}
      page={{ name: "staff" }}
    >
      <div className={styles.face}>
        <StaffNames />
      </div>
    </DeskObject>
  );
}

// Everybody under contract with you: your fighters first, and then the professionals.
function useStaff(): StaffMember[] {
  const { fighters, employees } = useOffice().gameView.office;
  return [
    ...fighters
      .filter(({ isYours, isDead }) => isYours && !isDead)
      .map(({ id, name }): StaffMember => ({
        id,
        name,
        job: "Fighter",
        page: { name: "fighter", fighterId: id },
      })),
    ...employees.map(({ id, name, profession, actionPoints }): StaffMember => ({
      id,
      name,
      job: profession,
      actionPoints,
      page: { name: "professional", professionalId: id },
    })),
  ];
}

// Who works for you and what they do, written by hand. With nobody, the page is blank. In the hand
// each name opens that person.
export function StaffNames({ isHeldUp = false }: { isHeldUp?: boolean }) {
  const { openPage } = useOffice();
  const { shownItems, pageNumber, pageCount, turnPage } = usePageTurns(
    "clipboard",
    useStaff(),
    namesPerPage,
  );

  return (
    <>
      <ul className={styles.staffNames} aria-label="Staff">
        {shownItems.map((member) => (
          <li key={member.id}>
            {isHeldUp ? (
              <button
                type="button"
                className={styles.staffLine}
                onClick={() => openPage(member.page)}
              >
                <StaffLine member={member} />
              </button>
            ) : (
              <span className={styles.staffLine}>
                <StaffLine member={member} />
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

// Whoever has nothing left to do this week is in faded ink, so that the others stand out.
function StaffLine({ member: { id, name, job, actionPoints } }: { member: StaffMember }) {
  const isBusy = actionPoints === 0;
  return (
    <>
      <span className={styles.staffName} data-busy={isBusy || undefined}>
        {name}
      </span>
      <span data-busy={isBusy || undefined}>
        <span className="visually-hidden">, </span>
        {job}
      </span>
      {actionPoints !== undefined &&
        (isBusy ? (
          <span className={styles.staffBusy}>
            <span className="visually-hidden">, </span>
            busy
          </span>
        ) : (
          <span className="visually-hidden">, available</span>
        ))}
      <FightsThisWeekMark fighterId={id} className={styles.staffMark} />
      <InjuredMark fighterId={id} className={styles.staffMark} />
    </>
  );
}
