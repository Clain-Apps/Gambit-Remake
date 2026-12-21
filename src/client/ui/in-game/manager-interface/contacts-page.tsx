import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageBanner } from "./page-banner";
import { PersonButton } from "./person-button";
import { PhoneTabs } from "./phone-tabs";
import { bannerPictures } from "./pictures/office-pictures";

export function ContactsPage() {
  const { gameView, openPage } = useOffice();
  const { employees, fighters, rivals } = gameView.office;
  const yourFighters = fighters.filter(({ isYours }) => isYours);

  return (
    <>
      <PhoneTabs currentRoute="contacts" />
      <PageBanner image={bannerPictures.contacts} title="Contacts" />

      <h3>Your people</h3>
      {employees.length + yourFighters.length === 0 && <p>Nobody works for you yet.</p>}
      <ul className={styles.contactList}>
        {employees.map(({ id, name, portrait, profession }) => (
          <li key={id}>
            <PersonButton kind="professional" id={id} name={name} portrait={portrait} />
            <span className={styles.contactRole}>{profession}</span>
          </li>
        ))}
        {yourFighters.map(({ id, name, portrait }) => (
          <li key={id}>
            <PersonButton kind="fighter" id={id} name={name} portrait={portrait} />
            <span className={styles.contactRole}>Your fighter</span>
          </li>
        ))}
      </ul>

      <h3>Managers</h3>
      <ul className={styles.contactList}>
        {rivals.map(({ id, name, portrait }) => (
          <li key={id}>
            <PersonButton kind="manager" id={id} name={name} portrait={portrait} />
          </li>
        ))}
      </ul>

      <h3>Others</h3>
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
