import type { Employee } from "@/shared-types/game/employee";
import { describeContract } from "./contract-text";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

export function MyTeamPage() {
  const { gameView, openPage } = useOffice();
  const { employees, fighters, orders } = gameView.office;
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
      <p>Wages due at the end of this week: ${weeklyWages}.</p>

      {leaving.length > 0 && (
        <p>
          In their final week:{" "}
          {leaving.map(({ kind, id, name }) => (
            <PersonButton key={id} kind={kind} id={id} name={name} />
          ))}
          . Fighters can be offered a new contract. Staff go back to looking for work.
        </p>
      )}

      <af-heading level="3">Fighters</af-heading>
      {yourFighters.length === 0 && <p>You have no fighters.</p>}
      <ul className={styles.plainList}>
        {yourFighters.map(({ id, name, contract }) => {
          const isFighting = gameView.weekFighters.some((fighter) => fighter.id === id);
          return (
            <li key={id}>
              <PersonButton kind="fighter" id={id} name={name} />{" "}
              {contract && describeContract(contract)}.{isFighting && " Fights this week."}
              {describeOrdersFor(orders.filter(({ targetId }) => targetId === id).length)}
            </li>
          );
        })}
      </ul>

      <af-heading level="3">Staff</af-heading>
      {employees.length === 0 && <p>You have no staff.</p>}
      <ul className={styles.plainList}>
        {sortedEmployees.map((employee) => (
          <EmployeeLine key={employee.id} employee={employee} />
        ))}
      </ul>

      {(yourFighters.length === 0 || employees.length === 0) && (
        <button type="button" onClick={() => openPage({ name: "job-seekers" })}>
          See job seekers
        </button>
      )}
    </>
  );
}

function EmployeeLine({ employee }: { employee: Employee }) {
  const { id, name, profession, skill, contract, actionPoints } = employee;
  return (
    <li>
      <strong>{actionPoints > 0 ? "Free" : "Busy"}</strong>{" "}
      <PersonButton kind="professional" id={id} name={name} /> {profession}, skill {skill},{" "}
      {describeContract(contract)}.
    </li>
  );
}

function describeOrdersFor(numberOfOrders: number): string {
  if (numberOfOrders === 0) return "";
  return ` ${numberOfOrders} ${numberOfOrders === 1 ? "order" : "orders"} this week.`;
}
