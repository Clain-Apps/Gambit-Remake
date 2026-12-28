import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { gameContents, type GameContents } from "@/shared-game-rules/game-modes";
import { GamePicture } from "@/client/ui/game-picture";
import { abilityPictures } from "@/client/ui/in-game/manager-interface/pictures/ability-pictures";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { writeMoney } from "@/client/ui/in-game/write-money";
import type { GameResults, ManagerResult } from "@/shared-types/game/game-results";
import type { AbilityName } from "@/shared-types/game/order";
import { readManagerColour } from "./manager-colours";
import styles from "./post-game-results.module.scss";

// One panel each: what matters at a glance, and everything else behind "More information".
export function ManagerCards({
  results: { gameMode, managers, fighters },
  winnerId,
  playerId,
}: {
  results: GameResults;
  winnerId: string | undefined;
  playerId: string | undefined;
}) {
  const contents = gameContents[gameMode];
  return (
    <ul className={styles.managers}>
      {managers.map((manager, place) => {
        const { id, name, portrait, hasGivenUp, money, debt, numberOfFighters, record } = manager;
        const notes = [
          id === winnerId && "Winner",
          id === playerId && "You",
          hasGivenUp && "Gave up",
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <li
            key={id}
            className={styles.managerCard}
            data-winner={id === winnerId || undefined}
            style={{ borderLeftColor: readManagerColour(place) }}
          >
            <header>
              <Portrait portrait={portrait} name={name} className={styles.cardFace} />
              <h3>{name}</h3>
              <small>{notes}</small>
            </header>
            <dl className={styles.figures}>
              <Figure label="Money" value={writeMoney(money)} />
              {contents.hasLoanShark && <Figure label="Debt" value={writeMoney(debt)} />}
              <Figure label="Fights won" value={record.fightsWon} />
              <Figure label="Fighters" value={numberOfFighters} />
            </dl>
            <details className={styles.more}>
              <summary>More information</summary>
              <ManagerDetails
                contents={contents}
                manager={manager}
                theirFighters={fighters.filter(({ managerId }) => managerId === id)}
              />
            </details>
          </li>
        );
      })}
    </ul>
  );
}

function ManagerDetails({
  contents: { professions, hasLoanShark },
  manager: { staff, lawyerSkill, strength, record },
  theirFighters,
}: {
  contents: GameContents;
  manager: ManagerResult;
  theirFighters: GameResults["fighters"];
}) {
  const orders = Object.entries(record.orderCounts) as [AbilityName, number][];
  // Courts, jail, killing and the gang strength all come with the other professions.
  const hasEveryProfession = professions === "all";
  return (
    <>
      <h4>Money</h4>
      <dl className={styles.figures}>
        <Figure label="Wages paid" value={writeMoney(record.wagesPaid)} />
        <Figure label="Prizes and cuts" value={writeMoney(record.prizeMoney)} />
        <Figure label="Bets won" value={`${record.betsWon} of ${record.betsPlaced}`} />
        <Figure label="Staked" value={writeMoney(record.amountStaked)} />
        <Figure label="Betting result" value={writeMoney(record.bettingProfit)} />
      </dl>

      <h4>Trouble</h4>
      <dl className={styles.figures}>
        {hasEveryProfession && (
          <>
            <Figure label="Cases won" value={record.casesWon} />
            <Figure label="Cases lost" value={record.casesLost} />
            <Figure label="Weeks in jail" value={record.weeksInJail} />
            <Figure label="Fighters killed" value={record.fightersLost} />
          </>
        )}
        <Figure label="Injuries" value={record.injuries} />
      </dl>

      <h4>Orders given</h4>
      {orders.length === 0 ? (
        <p>None.</p>
      ) : (
        <ul className={styles.orders}>
          {orders.map(([abilityName, count]) => (
            <li key={abilityName}>
              <GamePicture
                image={abilityPictures[abilityName]}
                alt=""
                className={styles.orderPicture}
              />
              {abilityDefinitions[abilityName].label} × {count}
            </li>
          ))}
        </ul>
      )}

      <h4>Staff{hasEveryProfession && ` (lawyer skill ${lawyerSkill}, muscle ${strength})`}</h4>
      <p>
        {staff
          .map(({ name, profession, skill }) => `${name}, ${profession} ${skill}`)
          .join(" · ") || "Nobody."}
      </p>

      <h4>Fighters</h4>
      <p>
        {theirFighters
          .map(
            ({ name, numberOfWins, numberOfFights }) =>
              `${name} (won ${numberOfWins} of ${numberOfFights})`,
          )
          .join(" · ") || "Nobody."}
      </p>

      <h4>Week by week</h4>
      <table className={styles.weeks}>
        <thead>
          <tr>
            <th scope="col">Week</th>
            <th scope="col">Money</th>
            {hasLoanShark && <th scope="col">Debt</th>}
            <th scope="col">Fighters</th>
            <th scope="col">Staff</th>
          </tr>
        </thead>
        <tbody>
          {record.history.map((week) => (
            <tr key={week.weekNumber}>
              <th scope="row">{week.weekNumber}</th>
              <td>{writeMoney(week.money)}</td>
              {hasLoanShark && <td>{writeMoney(week.debt)}</td>}
              <td>{week.fighters}</td>
              <td>{week.staff}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Figure({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
