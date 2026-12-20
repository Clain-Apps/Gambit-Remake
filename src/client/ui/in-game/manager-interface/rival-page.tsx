import type { ReactNode } from "react";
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
      <PageTitle>{rival.name}</PageTitle>
      <p>
        Rival manager. {rival.hasGivenUp ? "Has given up." : isReady ? "Ready." : "Not ready yet."}
      </p>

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
    employees: listOrNone(
      facts.employees?.value.map(
        ({ name, profession, skill }) => `${name} (${profession}, ${skill})`,
      ),
    ),
    fighters: facts.fighters?.value.length
      ? facts.fighters.value.map(({ id, name }) => (
          <PersonButton key={id} kind="fighter" id={id} name={name} />
        ))
      : "None",
    evidence: listOrNone(facts.evidence?.value),
    recentActivity: listOrNone(facts.recentActivity?.value),
  };
}

function listOrNone(items: string[] = []): ReactNode {
  return items.length === 0 ? "None" : items.join("; ");
}
