import { GamePicture } from "@/client/ui/game-picture";
import { readJobSeekerRole, shortenRoleName } from "../job-seeker-role";
import { useOffice } from "../office-context";
import { jobSeekerPictures } from "../pictures/job-seeker-pictures";
import { deskPictures } from "../pictures/office-pictures";
import { usePageTurns } from "../use-page-turns";
import { DeskObject } from "./desk-object";
import styles from "./desk.module.scss";

const spacesInPaper = 8;

// The Herald's classifieds: who is looking for work. They are too small to press one by one, so the
// whole paper is picked up to be read, and its listings open from there.
export function Newspaper() {
  const { gameView, openPage } = useOffice();
  const { jobSeekers } = gameView.office;
  // Turning the page takes up a space of its own.
  const listingsPerPage = jobSeekers.length > spacesInPaper ? spacesInPaper - 1 : spacesInPaper;
  const { shownItems, pageNumber, pageCount, turnPage } = usePageTurns(jobSeekers, listingsPerPage);

  return (
    <DeskObject
      image={deskPictures.newspaper}
      className={styles.newspaper}
      label={`The Herald: job seekers (${jobSeekers.length})`}
      onOpen={() => openPage({ name: "job-seekers" })}
    >
      <ul className={styles.classifieds} aria-label="Classifieds">
        {shownItems.map((jobSeeker) => {
          const role = readJobSeekerRole(jobSeeker);
          return (
            <li key={jobSeeker.id} className={styles.listing}>
              <GamePicture image={jobSeekerPictures[role]} className={styles.listingPicture} />
              <span className={styles.listingName}>{jobSeeker.name}</span>
              <span className={styles.listingRole}>{shortenRoleName(role)}</span>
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
