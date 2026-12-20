import { useState } from "react";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

export function IntelPage() {
  const { weekNumber, weekFighters, office } = useOffice().gameView;
  const [nameFilter, setNameFilter] = useState("");

  function matchesFilter({ name }: { name: string }): boolean {
    return name.toLowerCase().includes(nameFilter.trim().toLowerCase());
  }

  return (
    <>
      <PageTitle>Intel</PageTitle>
      <p>What you know about others. Nobody else can see this. It is week {weekNumber}.</p>
      <label>
        Find by name
        <input
          type="search"
          value={nameFilter}
          onChange={(event) => setNameFilter(event.target.value)}
        />
      </label>

      <af-heading level="3">Fighters</af-heading>
      <ul className={styles.plainList}>
        {office.fighters.filter(matchesFilter).map(({ id, name, isYours, isDead, facts }) => (
          <li key={id}>
            <PersonButton kind="fighter" id={id} name={name} />{" "}
            {isYours ? "Your fighter. " : `${Object.keys(facts).length} of 8 facts learned. `}
            {isDead && "Dead. "}
            {weekFighters.some((fighter) => fighter.id === id) && "Fights this week."}
          </li>
        ))}
      </ul>

      <af-heading level="3">Managers</af-heading>
      <ul className={styles.plainList}>
        {office.rivals.filter(matchesFilter).map(({ id, name, hasGivenUp, facts }) => (
          <li key={id}>
            <PersonButton kind="manager" id={id} name={name} /> {Object.keys(facts).length} of 6
            facts learned.{hasGivenUp && " Has given up."}
          </li>
        ))}
      </ul>
    </>
  );
}
