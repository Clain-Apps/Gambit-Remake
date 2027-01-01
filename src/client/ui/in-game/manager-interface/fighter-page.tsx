import type { ReactNode } from "react";
import { GameGuide } from "@/client/ui/game-guide/game-guide";
import { fighterFactLabels } from "@/shared-game-rules/fact-labels";
import type { FighterRecord, FighterShape } from "@/shared-types/game/fighter";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { AbilityList, listAbilitiesForFighter } from "./ability-list";
import { ContractRows } from "./contract-rows";
import { FactValue } from "./fact-line";
import { FightsThisWeekMark } from "./fist-marks";
import { LearnableStats } from "./learnable-stats";
import { useOffice } from "./office-context";
import { OrdersForPerson } from "./orders-for-person";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";
import { PersonCard } from "./person-card";
import styles from "./person-card.module.scss";

// The one card for a fighter, whether reached from the monitor, the Herald, the album or the phone.
export function FighterPage({ fighterId }: { fighterId: string }) {
  const { gameView } = useOffice();
  const { pastFights, office } = gameView;
  const fighter = office.fighters.find(({ id }) => id === fighterId);
  if (fighter === undefined) return <PageTitle>Unknown fighter</PageTitle>;

  const { isYours, isDead, facts, contract, requestedContract } = fighter;
  const fightsSeen = pastFights.filter(({ fighters }) =>
    fighters.some(({ id }) => id === fighterId),
  );

  return (
    <PersonCard
      person={fighter}
      isNameAbove
      mark={<FightsThisWeekMark fighterId={fighterId} className={styles.cornerMark} />}
      summary={
        <>
          <span>{isDead ? "Dead" : isYours ? "Your fighter" : "Fighter"}</span>
          <span className={styles.record}>
            {fighterFactLabels.managerName}{" "}
            <FactValue fact={facts.managerName}>{describeManager(gameView, facts)}</FactValue>
          </span>
        </>
      }
      facts={
        <>
          <LearnableStats
            fighter={fighter}
            weekNumber={gameView.weekNumber}
            gameMode={gameView.gameMode}
          />
          {fighter.shape !== null && (
            <dl className={`${styles.factTable} ${styles.shape}`}>
              <ShapeLines shape={fighter.shape} />
            </dl>
          )}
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
      <GameGuide rootTopicId="fighters" />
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
