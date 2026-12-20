import type { JobSeeker } from "@/shared-types/game/employee";
import { describeRequest } from "./contract-text";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

export function JobSeekersPage() {
  const { jobSeekers } = useOffice().gameView.office;
  const professionals = jobSeekers.filter(({ kind }) => kind === "professional");
  const fighters = jobSeekers.filter(({ kind }) => kind === "fighter");

  return (
    <>
      <PageTitle>Job Seekers</PageTitle>
      <p>
        These people are looking for work this week only. Every manager sees them, but offers are
        private. They answer at the end of the week.
      </p>
      <af-heading level="3">Professionals</af-heading>
      <JobSeekerList jobSeekers={professionals} />
      <af-heading level="3">Fighters</af-heading>
      <JobSeekerList jobSeekers={fighters} />
    </>
  );
}

function JobSeekerList({ jobSeekers }: { jobSeekers: JobSeeker[] }) {
  if (jobSeekers.length === 0) return <p>Nobody this week.</p>;
  return (
    <ul className={styles.plainList}>
      {jobSeekers.map((jobSeeker) => (
        <li key={jobSeeker.id}>
          <PersonButton kind={jobSeeker.kind} id={jobSeeker.id} name={jobSeeker.name} />{" "}
          {jobSeeker.kind === "professional" &&
            `${jobSeeker.profession}, skill ${jobSeeker.skill}, `}
          {describeRequest(jobSeeker.requestedContract)}. <OfferButton candidateId={jobSeeker.id} />
        </li>
      ))}
    </ul>
  );
}

// Shows the offer already made this week, or the way to make one.
export function OfferButton({ candidateId }: { candidateId: string }) {
  const { gameView, openPage } = useOffice();
  const offer = gameView.office.orders.find(
    ({ abilityName, targetId }) => abilityName === "offer-contract" && targetId === candidateId,
  );
  if (offer !== undefined) {
    return <strong>Your offer of ${offer.weeklyPay} a week is waiting for an answer.</strong>;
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
