import type { Professional } from "@/shared-types/game/employee";
import { AbilityList, AbilityPreview, listAbilitiesForPerformer } from "./ability-list";
import { ContractRows } from "./contract-rows";
import { useOffice } from "./office-context";
import { OrdersForPerson } from "./orders-for-person";
import { PageTitle } from "./page-title";
import { PersonCard } from "./person-card";

// An employee's card, or a candidate's while they are looking for work. Which one it is depends on
// who they work for now, never on where the card was opened from.
export function ProfessionalPage({ professionalId }: { professionalId: string }) {
  const { employees, jobSeekers, orders } = useOffice().gameView.office;

  const employee = employees.find(({ id }) => id === professionalId);
  if (employee !== undefined) {
    const { actionPoints, contract, profession } = employee;
    return (
      <PersonCard
        person={employee}
        summary={
          <>
            <Trade professional={employee} />
            <span>
              {actionPoints === 0
                ? "Busy this week"
                : `${actionPoints} action ${actionPoints === 1 ? "point" : "points"}`}
            </span>
          </>
        }
      >
        <ContractRows personId={professionalId} contract={contract} />
        <AbilityList
          names={listAbilitiesForPerformer(false, profession)}
          performerId={professionalId}
        />
        <OrdersForPerson
          orders={orders.filter(({ performerId }) => performerId === professionalId)}
          describeOther={({ targetName }) => (targetName === null ? "" : `: ${targetName}`)}
        />
      </PersonCard>
    );
  }

  const jobSeeker = jobSeekers.find(({ id }) => id === professionalId);
  if (jobSeeker?.kind !== "professional") return <PageTitle>They have left</PageTitle>;
  return (
    <PersonCard person={jobSeeker} summary={<Trade professional={jobSeeker} />}>
      <AbilityPreview names={listAbilitiesForPerformer(false, jobSeeker.profession)} />
      <ContractRows personId={professionalId} requestedContract={jobSeeker.requestedContract} />
      <AbilityList names={["offer-contract"]} targetId={professionalId} />
    </PersonCard>
  );
}

function Trade({ professional: { profession, skill } }: { professional: Professional }) {
  return (
    <>
      <span>{profession}</span>
      <span>Skill: {skill} of 3</span>
    </>
  );
}
