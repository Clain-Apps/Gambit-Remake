import { GamePicture } from "@/client/ui/game-picture";
import type { JobSeeker } from "@/shared-types/game/employee";
import { readJobSeekerRole } from "../job-seeker-role";
import { FightsThisWeekMark } from "../fist-marks";
import { useOffice } from "../office-context";
import { findPageForPerson } from "../office-page";
import { jobSeekerPictures } from "../pictures/job-seeker-pictures";
import { deskPictures } from "../pictures/office-pictures";
import { usePageTurns } from "../use-page-turns";
import { DeskObject } from "./desk-object";
import deskStyles from "./desk.module.scss";
import styles from "./object-face.module.scss";

// As many as there are printed lines.
const listingsPerPage = 8;

// Longer words than this are printed smaller, to leave room for the pay.
const longestWordsAtFullSize = 12;

export function Newspaper() {
  const { jobSeekers } = useOffice().gameView.office;

  return (
    <DeskObject
      image={deskPictures.newspaper}
      className={deskStyles.newspaper}
      label={`The Herald: job seekers (${jobSeekers.length})`}
      page={{ name: "job-seekers" }}
    >
      <div className={styles.face}>
        <Classifieds />
      </div>
    </DeskObject>
  );
}

// Who is looking for work, by trade, fighters by name too, and by what they ask for a week. On the desk they are too small to
// press one by one. In the hand each one opens that person.
export function Classifieds({ isHeldUp = false }: { isHeldUp?: boolean }) {
  const { gameView, openPage } = useOffice();
  const { shownItems, pageNumber, pageCount, turnPage } = usePageTurns(
    "newspaper",
    gameView.office.jobSeekers,
    listingsPerPage,
  );

  return (
    <>
      <ul className={styles.classifieds} aria-label="Classifieds">
        {shownItems.map((jobSeeker) => {
          const page = findPageForPerson(gameView, jobSeeker);
          return (
            <li key={jobSeeker.id}>
              {isHeldUp && page !== undefined ? (
                <button type="button" className={styles.listing} onClick={() => openPage(page)}>
                  <Listing jobSeeker={jobSeeker} />
                </button>
              ) : (
                <span className={styles.listing}>
                  <Listing jobSeeker={jobSeeker} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {isHeldUp && pageCount > 1 && (
        <button type="button" className={styles.turnNewspaperPage} onClick={turnPage}>
          Turn page {pageNumber}/{pageCount} ›
        </button>
      )}
    </>
  );
}

// Fighters are printed with their name. Of the others only a screen reader hears it, because two of the
// same trade can ask for the same.
function Listing({ jobSeeker }: { jobSeeker: JobSeeker }) {
  const role = readJobSeekerRole(jobSeeker);
  const isFighter = jobSeeker.kind === "fighter";
  const words = isFighter ? `${role} ${jobSeeker.name}` : role;
  return (
    <>
      <GamePicture image={jobSeekerPictures[role]} className={styles.listingPicture} />
      <span
        className={styles.listingRole}
        data-long={words.length > longestWordsAtFullSize || undefined}
      >
        {!isFighter && <span className="visually-hidden">{jobSeeker.name}, </span>}
        {words}
      </span>
      <FightsThisWeekMark fighterId={jobSeeker.id} className={styles.listingMark} />
      <span>
        ${jobSeeker.requestedContract.weeklyPay}
        <span className="visually-hidden"> a week</span>
      </span>
    </>
  );
}
