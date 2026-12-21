import { useState } from "react";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageBanner } from "./page-banner";
import { PersonButton } from "./person-button";
import { bannerPictures } from "./pictures/office-pictures";

export function IntelPage() {
  const { weekNumber, weekFighters, office } = useOffice().gameView;
  const [nameFilter, setNameFilter] = useState("");

  function matchesFilter({ name }: { name: string }): boolean {
    return name.toLowerCase().includes(nameFilter.trim().toLowerCase());
  }

  return (
    <>
      <PageBanner image={bannerPictures.surveillance} title="Intel" />
      <p>What you know about others. Nobody else can see this. It is week {weekNumber}.</p>
      <label>
        Find by name
        <input
          type="search"
          value={nameFilter}
          onChange={(event) => setNameFilter(event.target.value)}
        />
      </label>

      <h3>Fighters</h3>
      <ul className={styles.plainList}>
        {office.fighters
          .filter(matchesFilter)
          .map(({ id, name, portrait, isYours, isDead, facts }) => (
            <li key={id}>
              <PersonButton kind="fighter" id={id} name={name} portrait={portrait} />{" "}
              {isYours ? "Your fighter. " : `${Object.keys(facts).length} of 8 facts learned. `}
              {isDead && "Dead. "}
              {weekFighters.some((fighter) => fighter.id === id) && "Fights this week."}
            </li>
          ))}
      </ul>

      <h3>Managers</h3>
      <ul className={styles.plainList}>
        {office.rivals.filter(matchesFilter).map(({ id, name, portrait, hasGivenUp, facts }) => (
          <li key={id}>
            <PersonButton kind="manager" id={id} name={name} portrait={portrait} />{" "}
            {Object.keys(facts).length} of 6 facts learned.{hasGivenUp && " Has given up."}
          </li>
        ))}
      </ul>
    </>
  );
}
