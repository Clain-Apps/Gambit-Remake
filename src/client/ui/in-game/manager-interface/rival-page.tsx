import type { ReactNode } from "react";
import { gameContents } from "@/shared-game-rules/game-modes";
import { rivalFactLabels } from "@/shared-game-rules/fact-labels";
import type { RivalFactName, RivalFacts } from "@/shared-types/game/manager-office";
import { abilitiesForRival, AbilityList } from "./ability-list";
import { FactLine } from "./fact-line";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";
import { PersonCard } from "./person-card";
import styles from "./person-card.module.scss";

const factNames = Object.keys(rivalFactLabels) as RivalFactName[];

export function RivalPage({ rivalId }: { rivalId: string }) {
  const { players, office, gameMode } = useOffice().gameView;
  const rival = office.rivals.find(({ id }) => id === rivalId);
  if (rival === undefined) return <PageTitle>Unknown manager</PageTitle>;

  const { facts, hasGivenUp } = rival;
  const isReady = players.find(({ id }) => id === rivalId)?.isReady;

  return (
    <PersonCard
      person={rival}
      summary={
        <span>Manager · {hasGivenUp ? "Has given up" : isReady ? "Ready" : "Not ready"}</span>
      }
      facts={
        gameContents[gameMode].hasRivalFacts && (
          <>
            <h3>Known facts</h3>
            <dl className={styles.factTable}>
              {factNames.map((factName) => (
                <FactLine key={factName} label={rivalFactLabels[factName]} fact={facts[factName]}>
                  {summariseFact(facts, factName)}
                </FactLine>
              ))}
            </dl>
          </>
        )
      }
    >
      {!hasGivenUp && <AbilityList names={abilitiesForRival} targetId={rivalId} />}
      <FactDetails label={rivalFactLabels.employees}>
        {facts.employees?.value.map(({ id, name, portrait, profession, skill }) => (
          <li key={id}>
            <PersonButton kind="professional" id={id} name={name} portrait={portrait} />{" "}
            {profession}, skill {skill}
          </li>
        ))}
      </FactDetails>
      <FactDetails label={rivalFactLabels.fighters}>
        {facts.fighters?.value.map((fighter) => (
          <li key={fighter.id}>
            <PersonButton kind="fighter" {...fighter} />
          </li>
        ))}
      </FactDetails>
      <FactDetails label={rivalFactLabels.evidence}>
        {facts.evidence?.value.map((description, index) => (
          <li key={index}>{description}</li>
        ))}
      </FactDetails>
      <FactDetails label={rivalFactLabels.recentActivity}>
        {facts.recentActivity?.value.map((description, index) => (
          <li key={index}>{description}</li>
        ))}
      </FactDetails>
    </PersonCard>
  );
}

// An amount, or how many there are. FactDetails lists them.
function summariseFact(facts: RivalFacts, factName: RivalFactName): string {
  const value = facts[factName]?.value;
  if (Array.isArray(value)) return value.length === 0 ? "None" : String(value.length);
  return `$${value}`;
}

function FactDetails({ label, children }: { label: string; children: ReactNode[] | undefined }) {
  if (children === undefined || children.length === 0) return null;
  return (
    <section className={styles.details}>
      <h3>{label}</h3>
      <ul className={styles.detailList}>{children}</ul>
    </section>
  );
}
