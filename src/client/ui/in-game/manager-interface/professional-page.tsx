import { AbilityList, listAbilitiesForPerformer } from "./ability-list";
import { describeContract, describeRequest } from "./contract-text";
import { OfferButton } from "./job-seekers-page";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";

// An employee's record, or a candidate's while they are looking for work.
export function ProfessionalPage({ professionalId }: { professionalId: string }) {
  const { employees, jobSeekers, orders } = useOffice().gameView.office;
  const employee = employees.find(({ id }) => id === professionalId);
  if (employee !== undefined) {
    const { name, profession, skill, contract, actionPoints } = employee;
    const ordersThisWeek = orders.filter(({ performerId }) => performerId === professionalId);
    return (
      <>
        <PageTitle>{name}</PageTitle>
        <p>
          {profession}, skill {skill} of 3. Works for you: {describeContract(contract)}.
        </p>
        <p>
          {actionPoints > 0
            ? "Free this week."
            : `Busy this week${ordersThisWeek.length > 0 ? ` with ${ordersThisWeek.map(({ targetName }) => targetName ?? "selling").join(", ")}` : ""}.`}
        </p>
        <af-heading level="3">What {name} can do</af-heading>
        <AbilityList
          names={listAbilitiesForPerformer(false, profession)}
          performerId={professionalId}
        />
      </>
    );
  }

  const jobSeeker = jobSeekers.find(({ id }) => id === professionalId);
  if (jobSeeker?.kind !== "professional") return <PageTitle>They have left</PageTitle>;
  const { name, profession, skill, requestedContract } = jobSeeker;
  return (
    <>
      <PageTitle>{name}</PageTitle>
      <p>
        {profession}, skill {skill} of 3. Looking for work: {describeRequest(requestedContract)}.
      </p>
      <OfferButton candidateId={professionalId} />
    </>
  );
}
