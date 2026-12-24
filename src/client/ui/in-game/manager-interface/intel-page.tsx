import { useState } from "react";
import { fighterFactCount, rivalFactCount } from "@/shared-game-rules/fact-labels";
import type { FighterRecord } from "@/shared-types/game/fighter";
import { describeContract } from "./contract-text";
import { FinalWeekStamp } from "./final-week-stamp";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import type { IntelSection } from "./office-page";
import { PageBanner } from "./page-banner";
import { PersonButton } from "./person-button";
import { bannerPictures } from "./pictures/office-pictures";

const sections: { name: IntelSection; label: string }[] = [
  { name: "fighters", label: "Fighters" },
  { name: "managers", label: "Managers" },
];

// The binder, open at one of its two tabs.
export function IntelPage({ initialSection }: { initialSection: IntelSection }) {
  const { weekNumber, office } = useOffice().gameView;
  const [section, setSection] = useState(initialSection);
  const [nameFilter, setNameFilter] = useState("");

  function matchesFilter({ name }: { name: string }): boolean {
    return name.toLowerCase().includes(nameFilter.trim().toLowerCase());
  }

  return (
    <>
      <PageBanner image={bannerPictures.surveillance} title="Intel" />
      <div className={styles.sectionTabs} role="group" aria-label="Intel sections">
        {sections.map(({ name, label }) => (
          <button
            key={name}
            type="button"
            className={styles.sectionTab}
            aria-pressed={name === section}
            onClick={() => setSection(name)}
          >
            {label}
          </button>
        ))}
      </div>
      <p>What you know. Nobody else can see this. It is week {weekNumber}.</p>
      <label>
        Find by name
        <input
          type="search"
          value={nameFilter}
          onChange={(event) => setNameFilter(event.target.value)}
        />
      </label>

      {section === "fighters" ? (
        <FighterLists fighters={office.fighters.filter(matchesFilter)} />
      ) : (
        <ul className={styles.plainList}>
          {office.rivals.filter(matchesFilter).map(({ id, name, portrait, hasGivenUp, facts }) => (
            <li key={id}>
              <PersonButton kind="manager" id={id} name={name} portrait={portrait} />{" "}
              {Object.keys(facts).length} of {rivalFactCount} facts learned.
              {hasGivenUp && " Has given up."}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function FighterLists({ fighters }: { fighters: FighterRecord[] }) {
  const { weekFighters } = useOffice().gameView;
  const yourFighters = fighters.filter(({ isYours }) => isYours);
  const otherFighters = fighters.filter(({ isYours }) => !isYours);

  function describeFight(fighterId: string): string {
    return weekFighters.some(({ id }) => id === fighterId) ? " Fights this week." : "";
  }

  return (
    <>
      <h3>Your fighters</h3>
      {yourFighters.length === 0 && <p>None under contract.</p>}
      <ul className={styles.plainList}>
        {yourFighters.map(({ id, name, portrait, contract, requestedContract }) => (
          <li key={id}>
            <PersonButton kind="fighter" id={id} name={name} portrait={portrait} />{" "}
            {contract && `${describeContract(contract)}.`}
            {describeFight(id)} <FinalWeekStamp contract={contract} />{" "}
            {requestedContract !== null && "Wants a new contract."}
          </li>
        ))}
      </ul>

      <h3>Other fighters</h3>
      <ul className={styles.plainList}>
        {otherFighters.map(({ id, name, portrait, isDead, facts }) => (
          <li key={id}>
            <PersonButton kind="fighter" id={id} name={name} portrait={portrait} />{" "}
            {Object.keys(facts).length} of {fighterFactCount} facts learned.{isDead && " Dead."}
            {describeFight(id)}
          </li>
        ))}
      </ul>
    </>
  );
}
