import { Portrait } from "@/client/ui/in-game/portraits/portrait";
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
      <h3>Professionals</h3>
      <JobSeekerList jobSeekers={professionals} />
      <h3>Fighters</h3>
      <JobSeekerList jobSeekers={fighters} />
    </>
  );
}

function JobSeekerList({ jobSeekers }: { jobSeekers: JobSeeker[] }) {
  if (jobSeekers.length === 0) return <p>Nobody this week.</p>;
  return (
    <ul className={`${styles.plainList} ${styles.jobSeekerList}`}>
      {jobSeekers.map((jobSeeker) => (
        <li key={jobSeeker.id}>
          <Portrait
            portrait={jobSeeker.portrait}
            name={jobSeeker.name}
            className={styles.jobSeekerPhoto}
          />
          <p>
            <PersonButton kind={jobSeeker.kind} id={jobSeeker.id} name={jobSeeker.name} />{" "}
            {jobSeeker.kind === "professional" &&
              `${jobSeeker.profession}, skill ${jobSeeker.skill}, `}
            {describeRequest(jobSeeker.requestedContract)}.
          </p>
          <OfferButton candidateId={jobSeeker.id} />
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
