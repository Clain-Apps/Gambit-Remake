import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { AbilityList } from "./ability-list";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

export function EvidencePage() {
  const { evidence, rivals } = useOffice().gameView.office;
  const accusedRivals = rivals.filter(({ id }) =>
    evidence.some(({ accusedId }) => accusedId === id),
  );

  return (
    <>
      <PageTitle>Evidence</PageTitle>
      <p>
        Proof your agents collected, good enough for court. The accused does not know you have it.
      </p>
      {evidence.length === 0 && <p>You have no evidence left.</p>}
      {accusedRivals.map((rival) => (
        <section key={rival.id}>
          <h3>
            <PersonButton
              kind="manager"
              id={rival.id}
              name={rival.name}
              portrait={rival.portrait}
            />
          </h3>
          <ul className={styles.plainList}>
            {evidence
              .filter(({ accusedId }) => accusedId === rival.id)
              .map(({ id, crime, weekNumber, description }) => (
                <li key={id}>
                  Week {weekNumber}, {abilityDefinitions[crime].label}. {description}
                </li>
              ))}
          </ul>
          <AbilityList names={["prosecute-manager"]} targetId={rival.id} />
        </section>
      ))}
    </>
  );
}
