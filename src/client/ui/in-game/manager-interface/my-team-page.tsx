import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { Contract } from "@/shared-types/game/contract";
import type { Employee } from "@/shared-types/game/employee";
import { describeContract } from "./contract-text";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

// The payroll sheet on the clipboard: fighters, then staff.
export function MyTeamPage() {
  const { gameView, openPage } = useOffice();
  const { weekNumber, office } = gameView;
  const { employees, fighters, orders } = office;
  const yourFighters = fighters.filter(({ isYours }) => isYours);
  // Free staff first, then by profession.
  const sortedEmployees = employees.toSorted(
    (first, second) =>
      second.actionPoints - first.actionPoints || first.profession.localeCompare(second.profession),
  );
  const leaving = [
    ...employees.map((employee) => ({ ...employee, kind: "professional" as const })),
    ...yourFighters.map((fighter) => ({ ...fighter, kind: "fighter" as const })),
  ].filter(({ contract }) => contract?.weeksRemaining === 0);
  const weeklyWages = [...employees, ...yourFighters].reduce(
    (total, { contract }) => total + (contract?.weeklyPay ?? 0),
    0,
  );

  return (
    <>
      <PageTitle>My Team</PageTitle>
      <p className={styles.payrollSummary}>
        <span className={styles.payrollWeek}>Week {weekNumber}</span>
        <span>
          Wages due at the end of this week: <strong>${weeklyWages}</strong>.
        </span>
      </p>

      {leaving.length > 0 && (
        <p>
          In their final week:{" "}
          {leaving.map(({ kind, id, name }) => (
            <PersonButton key={id} kind={kind} id={id} name={name} />
          ))}
          . Fighters can be offered a new contract. Staff go back to looking for work.
        </p>
      )}

      <h3 className={styles.sectionTab}>Fighters</h3>
      {yourFighters.length === 0 && <p>You have no fighters.</p>}
      <ul className={styles.payroll}>
        {yourFighters.map(({ id, name, portrait, contract }) => {
          const isFighting = gameView.weekFighters.some((fighter) => fighter.id === id);
          const numberOfOrders = orders.filter(({ targetId }) => targetId === id).length;
          return (
            <li key={id} className={styles.payrollRow}>
              <Portrait portrait={portrait} name={name} className={styles.payrollPortrait} />
              <div className={styles.payrollDetails}>
                <PersonButton kind="fighter" id={id} name={name} className={styles.payrollName} />
                {contract && <p>{describeContract(contract)}.</p>}
                {isFighting && <p className={styles.payrollNote}>Fights this week.</p>}
                {numberOfOrders > 0 && (
                  <p className={styles.payrollNote}>{describeOrders(numberOfOrders)}</p>
                )}
              </div>
              <FinalWeekStamp contract={contract} />
            </li>
          );
        })}
      </ul>

      <h3 className={styles.sectionTab}>Staff</h3>
      {employees.length === 0 && <p>You have no staff.</p>}
      <ul className={styles.payroll}>
        {sortedEmployees.map((employee) => (
          <EmployeeRow key={employee.id} employee={employee} />
        ))}
      </ul>

      <button
        type="button"
        className={styles.seeJobSeekers}
        onClick={() => openPage({ name: "job-seekers" })}
      >
        See job seekers ›
      </button>
    </>
  );
}

function EmployeeRow({ employee }: { employee: Employee }) {
  const { id, name, portrait, profession, skill, contract, actionPoints } = employee;
  const isFree = actionPoints > 0;
  return (
    <li className={styles.payrollRow}>
      <Portrait portrait={portrait} name={name} className={styles.payrollPortrait} />
      <div className={styles.payrollDetails}>
        <PersonButton kind="professional" id={id} name={name} className={styles.payrollName} />
        <p className={styles.payrollNote}>
          {profession}, skill {skill}
        </p>
        <p>
          {describeContract(contract)}.{" "}
          <strong className={styles.availability} data-free={isFree}>
            {isFree ? "Free" : "Busy"}
          </strong>
        </p>
      </div>
      <FinalWeekStamp contract={contract} />
    </li>
  );
}

function FinalWeekStamp({ contract }: { contract: Contract | null | undefined }) {
  if (contract?.weeksRemaining !== 0) return null;
  return (
    <span className={styles.finalWeekStamp} aria-hidden="true">
      Final week
    </span>
  );
}

function describeOrders(numberOfOrders: number): string {
  return `${numberOfOrders} ${numberOfOrders === 1 ? "order" : "orders"} this week.`;
}
