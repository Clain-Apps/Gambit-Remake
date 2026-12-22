import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { Employee } from "@/shared-types/game/employee";
import { describeContract } from "./contract-text";
import { FinalWeekStamp } from "./final-week-stamp";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PaperPages } from "./paper-pages";
import { PersonButton } from "./person-button";
import { RoleSymbol } from "./role-symbol";

// The payroll sheet on the clipboard. Your fighters are in Intel.
export function StaffPage() {
  const { weekNumber, office } = useOffice().gameView;
  const { employees, fighters } = office;
  const yourFighters = fighters.filter(({ isYours }) => isYours);
  // Free staff first, then by profession.
  const sortedEmployees = employees.toSorted(
    (first, second) =>
      second.actionPoints - first.actionPoints || first.profession.localeCompare(second.profession),
  );
  const weeklyWages = [...employees, ...yourFighters].reduce(
    (total, { contract }) => total + (contract?.weeklyPay ?? 0),
    0,
  );

  return (
    <>
      <PageTitle>Staff</PageTitle>
      <p className={styles.payrollSummary}>
        Week {weekNumber} wages, fighters included: <strong>${weeklyWages}</strong>
      </p>
      {employees.length === 0 && (
        <p>You have no staff. The Herald lists who is looking for work.</p>
      )}
      <PaperPages items={sortedEmployees} label="Staff" rowHeightInRem={7.25}>
        {(employee) => <EmployeeRow employee={employee} />}
      </PaperPages>
    </>
  );
}

function EmployeeRow({ employee }: { employee: Employee }) {
  const { id, name, portrait, profession, skill, contract, actionPoints } = employee;
  return (
    <div className={styles.payrollRow}>
      <Portrait portrait={portrait} name={name} className={styles.payrollPortrait} />
      <div className={styles.payrollDetails}>
        <PersonButton
          kind="professional"
          id={id}
          name={name}
          className={`${styles.payrollName} ${styles.wholeRowButton}`}
        />
        <p>
          <RoleSymbol role={profession} className={styles.roleSymbol} /> {profession}, skill {skill}
          .{" "}
          <strong className={styles.availability} data-free={actionPoints > 0}>
            {actionPoints > 0 ? `${actionPoints} action left` : "Busy"}
          </strong>
        </p>
        <p>{describeContract(contract)}.</p>
      </div>
      <FinalWeekStamp contract={contract} />
    </div>
  );
}
