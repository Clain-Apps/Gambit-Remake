import { GamePicture } from "@/client/ui/game-picture";
import { readJobSeekerRole, shortenRoleName } from "../job-seeker-role";
import { useOffice } from "../office-context";
import { findPageForPerson } from "../office-page";
import { jobSeekerPictures } from "../pictures/job-seeker-pictures";
import { deskPictures } from "../pictures/office-pictures";
import { usePageTurns } from "../use-page-turns";
import { DeskObject } from "./desk-object";
import styles from "./desk.module.scss";

const spacesInPaper = 8;

// The Herald's classifieds: who is looking for work, by trade. Their number and what they ask for
// tell two of the same trade apart. Names are inside.
export function Newspaper() {
  const { gameView, openPage } = useOffice();
  const { jobSeekers } = gameView.office;
  // Turning the page takes up a space of its own.
  const listingsPerPage = jobSeekers.length > spacesInPaper ? spacesInPaper - 1 : spacesInPaper;
  const { shownItems, firstItemIndex, pageNumber, pageCount, turnPage } = usePageTurns(
    jobSeekers,
    listingsPerPage,
  );

  return (
    <DeskObject
      image={deskPictures.newspaper}
      className={styles.newspaper}
      label={`The Herald: job seekers (${jobSeekers.length})`}
      onOpen={() => openPage({ name: "job-seekers" })}
    >
      <ul className={styles.classifieds} aria-label="Classifieds">
        {shownItems.map((jobSeeker, index) => {
          const role = readJobSeekerRole(jobSeeker);
          const listingNumber = firstItemIndex + index + 1;
          const { weeklyPay } = jobSeeker.requestedContract;
          return (
            <li key={jobSeeker.id}>
              <button
                type="button"
                className={styles.listing}
                aria-label={`Listing ${listingNumber}: ${role}, asks for $${weeklyPay} a week`}
                onClick={() => {
                  const page = findPageForPerson(gameView, jobSeeker);
                  if (page !== undefined) openPage(page);
                }}
              >
                <GamePicture image={jobSeekerPictures[role]} className={styles.listingPicture} />
                <span className={styles.listingRole}>{shortenRoleName(role)}</span>
                <span className={styles.listingTerms}>
                  #{listingNumber} ${weeklyPay}
                </span>
              </button>
            </li>
          );
        })}
        {pageCount > 1 && (
          <li>
            <button type="button" className={styles.turnPage} onClick={() => turnPage()}>
              Turn page <span>{`${pageNumber}/${pageCount} ›`}</span>
            </button>
          </li>
        )}
      </ul>
    </DeskObject>
  );
}
