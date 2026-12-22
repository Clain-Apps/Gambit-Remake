import { GamePicture } from "@/client/ui/game-picture";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { JobSeeker } from "@/shared-types/game/employee";
import { describeRequest } from "./contract-text";
import { readJobSeekerRole } from "./job-seeker-role";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PaperPages } from "./paper-pages";
import { PersonButton } from "./person-button";
import { jobSeekerPictures } from "./pictures/job-seeker-pictures";

export function JobSeekersPage() {
  const { jobSeekers } = useOffice().gameView.office;

  return (
    <>
      <PageTitle>Job Seekers</PageTitle>
      <p className={styles.paperIntroduction}>
        Every manager sees these. Offers are private, and answered when the week ends.
      </p>
      {jobSeekers.length === 0 && <p>Nobody this week.</p>}
      <PaperPages items={jobSeekers} label="Job seekers" rowHeightInRem={6.75}>
        {(jobSeeker) => <Listing jobSeeker={jobSeeker} />}
      </PaperPages>
    </>
  );
}

function Listing({ jobSeeker }: { jobSeeker: JobSeeker }) {
  const { kind, id, name, portrait, requestedContract } = jobSeeker;
  const role = readJobSeekerRole(jobSeeker);

  return (
    <div className={styles.jobSeeker}>
      <Portrait portrait={portrait} name={name} className={styles.jobSeekerPhoto} />
      <div>
        <div className={styles.jobSeekerHeading}>
          <PersonButton kind={kind} id={id} name={name} />
          <OfferButton candidateId={id} />
        </div>
        <p>
          <GamePicture image={jobSeekerPictures[role]} className={styles.jobSeekerPicture} /> {role}
          {jobSeeker.kind === "professional" && `, skill ${jobSeeker.skill}`},{" "}
          {describeRequest(requestedContract)}.
        </p>
      </div>
    </div>
  );
}

// Shows the offer already made this week, or the way to make one.
export function OfferButton({ candidateId }: { candidateId: string }) {
  const { gameView, openPage } = useOffice();
  const offer = gameView.office.orders.find(
    ({ abilityName, targetId }) => abilityName === "offer-contract" && targetId === candidateId,
  );
  if (offer !== undefined) {
    return <strong>Offered ${offer.weeklyPay} a week</strong>;
  }
  return (
    <button
      type="button"
      onClick={() =>
        openPage({ name: "order", abilityName: "offer-contract", targetId: candidateId })
      }
    >
      Offer a contract
    </button>
  );
}
