import type { ReactNode } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { Professional } from "@/shared-types/game/employee";
import { AbilityList, listAbilitiesForPerformer } from "./ability-list";
import { describeContract, describeRequest } from "./contract-text";
import { OfferButton } from "./job-seekers-page";
import styles from "./manager-interface.module.scss";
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
        <ProfessionalHeader professional={employee}>
          {profession}, skill {skill} of 3. Works for you: {describeContract(contract)}.
        </ProfessionalHeader>
        <p>
          {actionPoints > 0
            ? "Free this week."
            : `Busy this week${ordersThisWeek.length > 0 ? ` with ${ordersThisWeek.map(({ targetName }) => targetName ?? "selling").join(", ")}` : ""}.`}
        </p>
        <h3>What {name} can do</h3>
        <AbilityList
          names={listAbilitiesForPerformer(false, profession)}
          performerId={professionalId}
        />
      </>
    );
  }

  const jobSeeker = jobSeekers.find(({ id }) => id === professionalId);
  if (jobSeeker?.kind !== "professional") return <PageTitle>They have left</PageTitle>;
  const { profession, skill, requestedContract } = jobSeeker;
  return (
    <>
      <ProfessionalHeader professional={jobSeeker}>
        {profession}, skill {skill} of 3. Looking for work: {describeRequest(requestedContract)}.
      </ProfessionalHeader>
      <OfferButton candidateId={professionalId} />
    </>
  );
}

function ProfessionalHeader({
  professional: { name, portrait },
  children,
}: {
  professional: Professional;
  children: ReactNode;
}) {
  return (
    <div className={styles.caseFileHeader}>
      <span className={styles.caseFilePhoto}>
        <Portrait portrait={portrait} name={name} />
      </span>
      <div>
        <PageTitle>{name}</PageTitle>
        <p className={styles.caseFileSummary}>{children}</p>
      </div>
    </div>
  );
}
