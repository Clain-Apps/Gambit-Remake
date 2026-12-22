import { GamePicture } from "@/client/ui/game-picture";
import type { JobSeeker } from "@/shared-types/game/employee";
import { countWeeks, describeOffer } from "./contract-text";
import { readJobSeekerRole } from "./job-seeker-role";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PaperPages } from "./paper-pages";
import { PersonButton } from "./person-button";
import { jobSeekerPictures } from "./pictures/job-seeker-pictures";

// The Herald held up to read: the same people as on the desk, with what they ask for. An offer is
// made from their card.
export function JobSeekersPage() {
  const { jobSeekers } = useOffice().gameView.office;

  return (
    <>
      <PageTitle>Job Seekers</PageTitle>
      <p className={styles.paperIntroduction}>
        Offers are private, and answered when the week ends.
      </p>
      {jobSeekers.length === 0 && <p>Nobody this week.</p>}
      <PaperPages items={jobSeekers} label="Job seekers" rowHeightInRem={3.75}>
        {(jobSeeker) => <Listing jobSeeker={jobSeeker} />}
      </PaperPages>
    </>
  );
}

function Listing({ jobSeeker }: { jobSeeker: JobSeeker }) {
  const { kind, id, name, requestedContract } = jobSeeker;
  const role = readJobSeekerRole(jobSeeker);
  const offer = describeOffer(useOffice().gameView.office.orders, id);

  return (
    <div className={styles.jobSeeker}>
      <GamePicture image={jobSeekerPictures[role]} className={styles.jobSeekerPicture} />
      <div>
        <PersonButton kind={kind} id={id} name={name} className={styles.wholeRowButton} />
        <p>
          {role}
          {jobSeeker.kind === "professional" && `, skill ${jobSeeker.skill}`}
        </p>
      </div>
      <p className={styles.jobSeekerTerms}>
        <span>${requestedContract.weeklyPay}/wk</span>
        {offer === undefined ? (
          <span>{countWeeks(requestedContract.numberOfWeeks)}</span>
        ) : (
          <strong>Offered {offer}</strong>
        )}
      </p>
    </div>
  );
}
