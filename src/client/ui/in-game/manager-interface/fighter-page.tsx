import type { ReactNode } from "react";
import { PublicityRating } from "@/client/ui/in-game/publicity-rating/publicity-rating";
import { maximumPublicity } from "@/shared-game-rules/publicity-rules";
import { fighterFactLabels } from "@/shared-game-rules/fact-labels";
import type { FighterFactName, FighterRecord, FighterShape } from "@/shared-types/game/fighter";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { AbilityList, listAbilitiesForFighter } from "./ability-list";
import { ContractRows } from "./contract-rows";
import { FactLine, FactValue } from "./fact-line";
import { useOffice } from "./office-context";
import { describeFightWeek, findNextFightWeek } from "./find-next-fight";
import { OrdersForPerson } from "./orders-for-person";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";
import { PersonCard } from "./person-card";
import styles from "./person-card.module.scss";

// Their manager and their record of fights and wins stand under the name instead.
const listedFactNames = [
  "strength",
  "fitness",
  "intelligence",
  "aggression",
] as const satisfies readonly FighterFactName[];

// The one card for a fighter, whether reached from the monitor, the Herald, the album or the phone.
export function FighterPage({ fighterId }: { fighterId: string }) {
  const { gameView, openPage } = useOffice();
  const { pastFights, office } = gameView;
  const fighter = office.fighters.find(({ id }) => id === fighterId);
  if (fighter === undefined) return <PageTitle>Unknown fighter</PageTitle>;

  const { isYours, isDead, facts, contract, requestedContract } = fighter;
  const nextFightWeek = isDead ? null : findNextFightWeek(gameView, fighterId);
  const fightsSeen = pastFights.filter(({ fighters }) =>
    fighters.some(({ id }) => id === fighterId),
  );

  return (
    <PersonCard
      person={fighter}
      isNameAbove
      summary={
        <>
          <span>{isDead ? "Dead" : isYours ? "Your fighter" : "Fighter"}</span>
          <span className={styles.record}>
            <GloveSymbol /> Fights{" "}
            <FactValue fact={facts.numberOfFights}>{facts.numberOfFights?.value}</FactValue>
          </span>
          <span className={styles.record}>
            <TrophySymbol /> Wins{" "}
            <FactValue fact={facts.numberOfWins}>{facts.numberOfWins?.value}</FactValue>
          </span>
          <span className={styles.record}>
            {fighterFactLabels.managerName}{" "}
            <FactValue fact={facts.managerName}>{describeManager(gameView, facts)}</FactValue>
          </span>
        </>
      }
      facts={
        <>
          <dl className={styles.factTable}>
            {listedFactNames.map((factName) => (
              <FactLine key={factName} label={fighterFactLabels[factName]} fact={facts[factName]}>
                {facts[factName]?.value}
              </FactLine>
            ))}
            <div className={styles.factLine}>
              <dt>Publicity</dt>
              <dd>
                <PublicityRating publicity={fighter.publicity} />{" "}
                <span aria-hidden="true">of {maximumPublicity}</span>
              </dd>
            </div>
            <div className={styles.factLine}>
              <dt>Next fight</dt>
              <dd className={styles.factValue}>
                {nextFightWeek === null ? "Unknown" : describeFightWeek(nextFightWeek, gameView)}
              </dd>
            </div>
            {fighter.shape !== null && <ShapeLines shape={fighter.shape} />}
          </dl>
          <button
            type="button"
            className={styles.factHelp}
            onClick={() => openPage({ name: "how-the-game-works" })}
          >
            How stats work
          </button>
        </>
      }
    >
      <ContractRows
        personId={fighterId}
        contract={contract}
        requestedContract={requestedContract}
      />
      {!isDead && <AbilityList names={listAbilitiesForFighter(isYours)} targetId={fighterId} />}
      <OrdersForPerson
        orders={office.orders.filter(({ targetId }) => targetId === fighterId)}
        describeOther={({ performerName }) => ` by ${performerName}`}
      />
      {fightsSeen.length > 0 && (
        <section className={styles.details}>
          <h3>Fights in this match</h3>
          <ul className={styles.detailList}>
            {fightsSeen.map(({ weekNumber, winner }) => (
              <li key={weekNumber}>
                Week {weekNumber}:{" "}
                {winner === null ? "draw" : winner.id === fighterId ? "won" : "lost"}
              </li>
            ))}
          </ul>
        </section>
      )}
    </PersonCard>
  );
}

function ShapeLines({ shape: { exhaustion, injuredUntilWeek } }: { shape: FighterShape }) {
  return (
    <>
      <div className={styles.factLine}>
        <dt>Exhaustion</dt>
        <dd className={styles.factValue} data-worrying={exhaustion >= 50 || undefined}>
          {exhaustion}%
        </dd>
      </div>
      {injuredUntilWeek !== null && (
        <div className={styles.factLine}>
          <dt>Injured</dt>
          <dd className={styles.factValue} data-worrying>
            until the end of week {injuredUntilWeek}
          </dd>
        </div>
      )}
    </>
  );
}

// The fact is only a name. It opens a card when it can mean nobody else.
function describeManager(
  { players }: PlayerGameView,
  { managerName }: FighterRecord["facts"],
): ReactNode {
  if (managerName === undefined) return null;
  if (managerName.value === null) return "None";
  const [manager, ...namesakes] = players.filter(({ name }) => name === managerName.value);
  if (manager === undefined || namesakes.length > 0) return managerName.value;
  return <PersonButton kind="manager" id={manager.id} name={manager.name} />;
}

function GloveSymbol() {
  return (
    <svg className={styles.symbol} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 2h6a6 6 0 0 1 6 6v3a5 5 0 0 1-2 4v2H7v-3.2A6 6 0 0 1 3 8.5C3 6.5 4.4 5.5 6 6.2V4a2 2 0 0 1 2-2ZM7 19h11v3H7z" />
    </svg>
  );
}

function TrophySymbol() {
  return (
    <svg className={styles.symbol} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M6 2h12v2h4v3a5 5 0 0 1-4.6 5A6 6 0 0 1 13 14.9V18h4v4H7v-4h4v-3.1A6 6 0 0 1 6.6 12 5 5 0 0 1 2 7V4h4V2Zm0 4H4v1a3 3 0 0 0 2 2.8V6Zm12 0v3.8A3 3 0 0 0 20 7V6h-2Z"
      />
    </svg>
  );
}
