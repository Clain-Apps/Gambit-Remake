import { useState } from "react";
import { writeMoney } from "@/client/ui/in-game/write-money";
import type { ManagerResult } from "@/shared-types/game/game-results";
import { readManagerColour } from "./manager-colours";
import styles from "./post-game-results.module.scss";

const width = 320;
const height = 150;
const margin = 8;

// Everybody's money, week by week. Touching a week says what each had then.
export function MoneyChart({ managers }: { managers: ManagerResult[] }) {
  const weekNumbers = [
    ...new Set(managers.flatMap(({ record }) => record.history.map((week) => week.weekNumber))),
  ].toSorted((first, second) => first - second);
  const lastWeek = weekNumbers.at(-1) ?? 0;
  const [chosenWeek, setChosenWeek] = useState(lastWeek);

  const amounts = managers.flatMap(({ record }) => record.history.map(({ money }) => money));
  const lowest = Math.min(0, ...amounts);
  const highest = Math.max(1, ...amounts);

  function placeWeek(weekNumber: number): number {
    return margin + (weekNumber / Math.max(1, lastWeek)) * (width - 2 * margin);
  }

  function placeMoney(money: number): number {
    return height - margin - ((money - lowest) / (highest - lowest)) * (height - 2 * margin);
  }

  const columnWidth = (width - 2 * margin) / Math.max(1, lastWeek);

  return (
    <figure className={styles.chart}>
      <figcaption>
        Money, week by week <small>(top line {writeMoney(highest)})</small>
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Money week by week">
        {[highest, (highest + lowest) / 2, lowest].map((money) => (
          <line
            key={money}
            className={styles.gridLine}
            x1={margin}
            x2={width - margin}
            y1={placeMoney(money)}
            y2={placeMoney(money)}
          />
        ))}
        <line
          className={styles.chosenLine}
          x1={placeWeek(chosenWeek)}
          x2={placeWeek(chosenWeek)}
          y1={margin}
          y2={height - margin}
        />
        {managers.map(({ id, record }, place) => (
          <g key={id} style={{ color: readManagerColour(place) }}>
            <polyline
              className={styles.moneyLine}
              points={record.history
                .map(({ weekNumber, money }) => `${placeWeek(weekNumber)},${placeMoney(money)}`)
                .join(" ")}
            />
            {record.history
              .filter(({ weekNumber }) => weekNumber === chosenWeek)
              .map(({ weekNumber, money }) => (
                <circle
                  key={weekNumber}
                  className={styles.moneyDot}
                  cx={placeWeek(weekNumber)}
                  cy={placeMoney(money)}
                  r={4}
                />
              ))}
          </g>
        ))}
        {weekNumbers.map((weekNumber) => (
          <rect
            key={weekNumber}
            x={placeWeek(weekNumber) - columnWidth / 2}
            width={columnWidth}
            height={height}
            fill="transparent"
            onPointerEnter={() => setChosenWeek(weekNumber)}
            onClick={() => setChosenWeek(weekNumber)}
          />
        ))}
      </svg>
      <p className={styles.chartWeek}>Week {chosenWeek}</p>
      <ul className={styles.legend}>
        {managers.map(({ id, name, record }, place) => {
          const week = record.history.find(({ weekNumber }) => weekNumber === chosenWeek);
          return (
            <li key={id}>
              <span style={{ background: readManagerColour(place) }} aria-hidden="true" />
              {name} <strong>{week === undefined ? "–" : writeMoney(week.money)}</strong>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
