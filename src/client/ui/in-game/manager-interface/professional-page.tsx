import type { Employee, Professional } from "@/shared-types/game/employee";
import { GameGuide } from "@/client/ui/game-guide/game-guide";
import { professionTopicIds } from "@/client/ui/game-guide/topics/staff-topics";
import { describeCurrentWork } from "@/shared-game-rules/explain-order-block";
import { AcceptPersonalOffer } from "./accept-personal-offer";
import {
  AbilityDurations,
  AbilityList,
  AbilityPreview,
  listAbilitiesForPerformer,
} from "./ability-list";
import { ContractRows } from "./contract-rows";
import { useOffice } from "./office-context";
import { OrdersForPerson } from "./orders-for-person";
import { PageTitle } from "./page-title";
import { PersonCard } from "./person-card";
import styles from "./person-card.module.scss";

// An employee's card, or a candidate's while they are looking for work. Which one it is depends on
// who they work for now, never on where the card was opened from.
export function ProfessionalPage({ professionalId }: { professionalId: string }) {
  const { employees, jobSeekers, orders, personalOffers } = useOffice().gameView.office;
  const personalOffer = personalOffers.find(({ id }) => id === professionalId);

  const employee = employees.find(({ id }) => id === professionalId);
  if (employee !== undefined) {
    const { actionPoints, contract, profession } = employee;
    return (
      <PersonCard
        person={employee}
        summary={
          <>
            <Trade professional={employee} />
            <span>{actionPoints === 0 ? "Not available" : "Available"}</span>
          </>
        }
      >
        <CurrentWork employee={employee} />
        {personalOffer !== undefined && <AcceptPersonalOffer offer={personalOffer} />}
        <ContractRows personId={professionalId} contract={contract} />
        <AbilityList
          names={listAbilitiesForPerformer(false, profession)}
          performerId={professionalId}
        />
        <AbilityDurations names={listAbilitiesForPerformer(false, profession)} />
        <OrdersForPerson
          orders={orders.filter(({ performerId }) => performerId === professionalId)}
          describeOther={({ targetName }) => (targetName === null ? "" : `: ${targetName}`)}
        />
        <GameGuide rootTopicId={professionTopicIds[profession]} />
      </PersonCard>
    );
  }

  if (personalOffer !== undefined) {
    return (
      <PersonCard person={personalOffer} summary={<Trade professional={personalOffer} />}>
        <AcceptPersonalOffer offer={personalOffer} />
        <AbilityPreview names={listAbilitiesForPerformer(false, personalOffer.profession)} />
        <GameGuide rootTopicId={professionTopicIds[personalOffer.profession]} />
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
      <GameGuide rootTopicId={professionTopicIds[jobSeeker.profession]} />
    </PersonCard>
  );
}

// Why nothing can be ordered from them now.
function CurrentWork({ employee: { id, name, actionPoints, job } }: { employee: Employee }) {
  const work = describeCurrentWork(useOffice().gameView, id);
  if (actionPoints > 0) return null;
  return (
    <section className={styles.advice}>
      <h3>{work === null ? "Starts next week" : "On a job"}</h3>
      <p>{work ?? `${name} has only just been hired.`}</p>
      {job?.order.abilityName === "do-surveillance" && (
        <p>Crimes caught so far: {job.evidenceFound}.</p>
      )}
    </section>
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
