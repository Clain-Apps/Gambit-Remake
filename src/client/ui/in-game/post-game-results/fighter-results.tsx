import type { CSSProperties, ReactNode } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { gameContents } from "@/shared-game-rules/game-modes";
import type { FighterResult, GameResults } from "@/shared-types/game/game-results";
import type { AnyPortrait } from "@/shared-types/game/portrait";
import styles from "./post-game-results.module.scss";

// One number about everybody in a table. The bar under it is as long as its share of the highest.
type Measure<Person> = {
  heading: string;
  explanation: string;
  read(person: Person): number;
  write?(value: number, person: Person): string;
  // More of it is worse, so nobody is praised for it.
  isBad?: boolean;
};

const fighterMeasures: Measure<FighterResult>[] = [
  { heading: "Str", explanation: "Strength", read: ({ strength }) => strength },
  { heading: "Fit", explanation: "Fitness", read: ({ fitness }) => fitness },
  { heading: "Int", explanation: "Intelligence", read: ({ intelligence }) => intelligence },
  { heading: "Agg", explanation: "Aggression", read: ({ aggression }) => aggression },
  { heading: "Ski", explanation: "Skill", read: ({ skill }) => skill },
  { heading: "Pub", explanation: "Publicity", read: ({ publicity }) => publicity },
  {
    heading: "Won",
    explanation: "Fights won, out of all their fights",
    read: ({ numberOfWins }) => numberOfWins,
    write: (wins, { numberOfFights }) => `${wins}/${numberOfFights}`,
  },
];

// Every fighter, with whoever they fought for.
export function FighterResults({
  results: { gameMode, fighters, managers },
}: {
  results: GameResults;
}) {
  const measures = gameContents[gameMode].hasPublicity
    ? fighterMeasures
    : fighterMeasures.filter(({ heading }) => heading !== "Pub");

  function describeDetail({ managerId, isDead }: FighterResult): string {
    const manager = managers.find(({ id }) => id === managerId);
    return [isDead && "Dead", manager?.name ?? (!isDead && "No manager")]
      .filter(Boolean)
      .join(" · ");
  }

  return (
    <ResultsTable
      title="Fighters"
      people={fighters}
      everybody={fighters}
      measures={measures}
      describePerson={(fighter) => ({
        name: fighter.name,
        portrait: fighter.portrait,
        detail: describeDetail(fighter),
        isOut: fighter.isDead,
      })}
      isFirstOfGroup={(fighter, previous) =>
        previous !== undefined && previous.managerId !== fighter.managerId
      }
    />
  );
}

function ResultsTable<Person extends { id: string }>({
  title,
  people,
  everybody,
  measures,
  describePerson,
  isFirstOfGroup,
}: {
  title: string;
  people: Person[];
  // Whom the bars compare with.
  everybody: Person[];
  measures: Measure<Person>[];
  describePerson(person: Person): {
    name: string;
    portrait: AnyPortrait | null;
    detail: string;
    isOut: boolean;
  };
  isFirstOfGroup?(person: Person, previous: Person | undefined): boolean;
}) {
  const highestValues = measures.map(({ read }) => Math.max(0, ...everybody.map(read)));

  return (
    <table className={styles.table} style={{ "--rows": people.length } as CSSProperties}>
      <thead>
        <tr>
          <th scope="col">{title}</th>
          {measures.map(({ heading, explanation }) => (
            <th key={heading} scope="col">
              <abbr title={explanation}>{heading}</abbr>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {people.map((person, index) => {
          const { name, portrait, detail, isOut } = describePerson(person);
          return (
            <tr
              key={person.id}
              data-out={isOut || undefined}
              data-new-group={isFirstOfGroup?.(person, people[index - 1]) || undefined}
            >
              <th scope="row">
                <span className={styles.person}>
                  <Portrait portrait={portrait} name={name} className={styles.face} />
                  <span className={styles.personWords}>
                    <strong>{name}</strong>
                    {detail !== "" && <small>{detail}</small>}
                  </span>
                </span>
              </th>
              {measures.map(({ heading, read, write = String, isBad }, measureIndex) => {
                const value = read(person);
                return (
                  <MeasuredValue
                    key={heading}
                    share={
                      highestValues[measureIndex] === 0 ? 0 : value / highestValues[measureIndex]
                    }
                    isBad={isBad}
                  >
                    {write(value, person)}
                  </MeasuredValue>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function MeasuredValue({
  share,
  isBad = false,
  children,
}: {
  share: number;
  isBad?: boolean;
  children: ReactNode;
}) {
  return (
    <td
      className={styles.measuredValue}
      data-highest={(share === 1 && !isBad) || undefined}
      data-bad={isBad || undefined}
      style={{ "--share": Math.max(0, share) } as CSSProperties}
    >
      {children}
    </td>
  );
}
