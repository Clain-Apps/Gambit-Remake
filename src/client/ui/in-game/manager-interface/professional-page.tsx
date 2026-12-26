import type { LongJob, Profession, Professional } from "@/shared-types/game/employee";
import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { AcceptPersonalOffer } from "./accept-personal-offer";
import { AbilityList, AbilityPreview, listAbilitiesForPerformer } from "./ability-list";
import { ContractRows } from "./contract-rows";
import { professionDescriptions } from "./describe-profession";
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
    const { actionPoints, contract, job, profession } = employee;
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
        <p className={styles.role}>{professionDescriptions[profession].role}</p>
        {job !== null && <CurrentJob job={job} />}
        {personalOffer !== undefined && <AcceptPersonalOffer offer={personalOffer} />}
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

  if (personalOffer !== undefined) {
    return (
      <PersonCard person={personalOffer} summary={<Trade professional={personalOffer} />}>
        <p className={styles.role}>{professionDescriptions[personalOffer.profession].role}</p>
        <AcceptPersonalOffer offer={personalOffer} />
        <AbilityPreview names={listAbilitiesForPerformer(false, personalOffer.profession)} />
      </PersonCard>
    );
  }

  const jobSeeker = jobSeekers.find(({ id }) => id === professionalId);
  if (jobSeeker?.kind !== "professional") return <PageTitle>They have left</PageTitle>;
  return (
    <PersonCard person={jobSeeker} summary={<Trade professional={jobSeeker} />}>
      <p className={styles.role}>{professionDescriptions[jobSeeker.profession].role}</p>
      <HiringAdvice profession={jobSeeker.profession} />
      <AbilityPreview names={listAbilitiesForPerformer(false, jobSeeker.profession)} />
      <ContractRows personId={professionalId} requestedContract={jobSeeker.requestedContract} />
      <AbilityList names={["offer-contract"]} targetId={professionalId} />
    </PersonCard>
  );
}

// What keeps them busy for some weeks.
function CurrentJob({ job: { order, lastWeek, evidenceFound } }: { job: LongJob }) {
  const { abilityName, targetName } = order;
  return (
    <p className={styles.contractRow}>
      <strong>{abilityDefinitions[abilityName].label}</strong>
      <span>
        {targetName} · {abilityName === "murder-fighter" ? "by" : "until"} week {lastWeek}
        {abilityName === "do-surveillance" && ` · ${evidenceFound} caught`}
      </span>
    </p>
  );
}

// Keeps a new player from paying for somebody they have no use for yet.
function HiringAdvice({ profession }: { profession: Profession }) {
  const { hiringAdvice } = professionDescriptions[profession];
  if (hiringAdvice === undefined) return null;
  const { isLateGame, reasonsToHire, warning } = hiringAdvice;
  return (
    <section className={styles.advice}>
      <h3>{isLateGame ? "Best late in the game" : "When to hire"}</h3>
      <p>Hire one when:</p>
      <ul>
        {reasonsToHire.map((reason) => (
          <li key={reason}>{reason}.</li>
        ))}
      </ul>
      <p>{warning}</p>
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
