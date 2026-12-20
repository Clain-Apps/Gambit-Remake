import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

export function ContactsPage() {
  const { gameView, openPage } = useOffice();
  const { employees, fighters, rivals } = gameView.office;
  const yourFighters = fighters.filter(({ isYours }) => isYours);

  return (
    <>
      <PageTitle>Contacts</PageTitle>
      <button type="button" onClick={() => openPage({ name: "activity" })}>
        Activity
      </button>

      <af-heading level="3">Your people</af-heading>
      {employees.length + yourFighters.length === 0 && <p>Nobody works for you yet.</p>}
      <ul className={styles.plainList}>
        {employees.map(({ id, name, profession }) => (
          <li key={id}>
            <PersonButton kind="professional" id={id} name={name} /> {profession}
          </li>
        ))}
        {yourFighters.map(({ id, name }) => (
          <li key={id}>
            <PersonButton kind="fighter" id={id} name={name} /> Your fighter
          </li>
        ))}
      </ul>

      <af-heading level="3">Managers</af-heading>
      <ul className={styles.plainList}>
        {rivals.map(({ id, name }) => (
          <li key={id}>
            <PersonButton kind="manager" id={id} name={name} />
          </li>
        ))}
      </ul>

      <af-heading level="3">Others</af-heading>
      <div className={styles.buttonRow}>
        <button type="button" onClick={() => openPage({ name: "loan-shark" })}>
          Loan shark
        </button>
        <button type="button" onClick={() => openPage({ name: "job-seekers" })}>
          Job seekers
        </button>
      </div>
    </>
  );
}
