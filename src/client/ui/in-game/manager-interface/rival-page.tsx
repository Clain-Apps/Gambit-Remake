import type { ReactNode } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { rivalFactLabels } from "@/shared-game-rules/fact-labels";
import type { RivalFactName, RivalFacts } from "@/shared-types/game/manager-office";
import { abilitiesForRival, AbilityList } from "./ability-list";
import { FactLine } from "./fact-line";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

const factNames = Object.keys(rivalFactLabels) as RivalFactName[];

export function RivalPage({ rivalId }: { rivalId: string }) {
  const { weekNumber, players, office } = useOffice().gameView;
  const rival = office.rivals.find(({ id }) => id === rivalId);
  if (rival === undefined) return <PageTitle>Unknown manager</PageTitle>;

  const isReady = players.find(({ id }) => id === rivalId)?.isReady;
  const factContents = describeFacts(rival.facts);

  return (
    <>
      <div className={styles.caseFileHeader}>
        <span className={styles.caseFilePhoto}>
          <Portrait portrait={rival.portrait} name={rival.name} />
        </span>
        <div>
          <PageTitle>{rival.name}</PageTitle>
          <p className={styles.caseFileSummary}>
            Rival manager.{" "}
            {rival.hasGivenUp ? "Has given up." : isReady ? "Ready." : "Not ready yet."}
          </p>
        </div>
      </div>

      <h3 className={styles.knowledgeBand}>
        What you know <span>it is week {weekNumber}</span>
      </h3>
      <dl className={styles.factTable}>
        {factNames.map((factName) => (
          <FactLine
            key={factName}
            label={rivalFactLabels[factName]}
            observedInWeek={rival.facts[factName]?.observedInWeek}
          >
            {factContents[factName]}
          </FactLine>
        ))}
      </dl>

      {!rival.hasGivenUp && (
        <>
          <h3 className={styles.actionsBand}>Actions</h3>
          <AbilityList names={abilitiesForRival} targetId={rivalId} />
        </>
      )}
    </>
  );
}

function describeFacts(facts: RivalFacts): Record<RivalFactName, ReactNode> {
  return {
    money: `$${facts.money?.value}`,
    debt: `$${facts.debt?.value}`,
    employees: facts.employees?.value.length
      ? facts.employees.value.map(({ id, name, portrait, profession, skill }) => (
          <span key={id} className={styles.rivalEmployee}>
            <PersonButton kind="professional" id={id} name={name} portrait={portrait} />
            {profession}, {skill}
          </span>
        ))
      : "None",
    fighters: facts.fighters?.value.length
      ? facts.fighters.value.map((fighter) => (
          <PersonButton key={fighter.id} kind="fighter" {...fighter} />
        ))
      : "None",
    evidence: listOrNone(facts.evidence?.value),
    recentActivity: listOrNone(facts.recentActivity?.value),
  };
}

function listOrNone(items: string[] = []): ReactNode {
  return items.length === 0 ? "None" : items.join("; ");
}
