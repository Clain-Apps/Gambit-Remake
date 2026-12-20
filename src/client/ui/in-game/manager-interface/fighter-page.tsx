import { fighterFactLabels } from "@/shared-game-rules/fact-labels";
import type { FighterFactName } from "@/shared-types/game/fighter";
import { AbilityList, listAbilitiesForFighter } from "./ability-list";
import { describeContract, describeRequest } from "./contract-text";
import { FactLine } from "./fact-line";
import { OfferButton } from "./job-seekers-page";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";

const factNames = Object.keys(fighterFactLabels) as FighterFactName[];

// The one record for a fighter, whether reached from the fight, Intel, My Team or Activity.
export function FighterPage({ fighterId }: { fighterId: string }) {
  const { weekNumber, weekFighters, pastFights, office } = useOffice().gameView;
  const fighter = office.fighters.find(({ id }) => id === fighterId);
  if (fighter === undefined) return <PageTitle>Unknown fighter</PageTitle>;

  const { name, isYours, isDead, facts, contract, requestedContract } = fighter;
  const isFighting = weekFighters.some(({ id }) => id === fighterId);
  const fightsSeen = pastFights.filter(({ fighters }) =>
    fighters.some(({ id }) => id === fighterId),
  );
  const ordersThisWeek = office.orders.filter(({ targetId }) => targetId === fighterId);

  return (
    <>
      <PageTitle>{name}</PageTitle>
      <p>
        {isDead ? "Dead. " : isYours ? "Your fighter. " : "Not your fighter. "}
        {isFighting && "Fights this week. "}
        {contract && `${describeContract(contract)}. `}
        {requestedContract && `${describeRequest(requestedContract)}. `.replace(/^a/, "A")}
      </p>
      {requestedContract !== null && <OfferButton candidateId={fighterId} />}

      <af-heading level="3">What you know (it is week {weekNumber})</af-heading>
      <dl>
        {factNames.map((factName) => {
          const fact = facts[factName];
          return (
            <FactLine
              key={factName}
              label={fighterFactLabels[factName]}
              observedInWeek={fact?.observedInWeek}
            >
              {fact && (fact.value ?? "No manager")}
            </FactLine>
          );
        })}
      </dl>

      {fightsSeen.length > 0 && (
        <>
          <af-heading level="3">Fights in this match</af-heading>
          <ul>
            {fightsSeen.map((fight) => (
              <li key={fight.weekNumber}>
                Week {fight.weekNumber}:{" "}
                {fight.winner === null ? "draw" : fight.winner.id === fighterId ? "won" : "lost"}
              </li>
            ))}
          </ul>
        </>
      )}

      {ordersThisWeek.length > 0 && (
        <p>
          Your orders this week:{" "}
          {ordersThisWeek
            .map(
              ({ performerName, abilityName, isResolved }) =>
                `${abilityName.replaceAll("-", " ")} by ${performerName} (${isResolved ? "done" : "waiting"})`,
            )
            .join(", ")}
          .
        </p>
      )}

      {!isDead && (
        <>
          <af-heading level="3">Actions</af-heading>
          <AbilityList names={listAbilitiesForFighter(isYours)} targetId={fighterId} />
        </>
      )}
    </>
  );
}
