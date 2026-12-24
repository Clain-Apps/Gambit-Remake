import type { CSSProperties, ReactNode } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { FighterResult, GameResults, ManagerResult } from "@/shared-types/game/game-results";
import type { PortraitName } from "@/shared-types/game/portrait";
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

const managerMeasures: Measure<ManagerResult>[] = [
  { heading: "Cash", explanation: "Cash", read: ({ money }) => money, write: writeMoney },
  {
    heading: "Debt",
    explanation: "Debt",
    read: ({ debt }) => debt,
    write: writeMoney,
    isBad: true,
  },
  { heading: "Law", explanation: "Total lawyer skill", read: ({ lawyerSkill }) => lawyerSkill },
  {
    heading: "Muscle",
    explanation: "Strength of thugs and hitmen",
    read: ({ strength }) => strength,
  },
  {
    heading: "Men",
    explanation: "Fighters under contract",
    read: ({ numberOfFighters }) => numberOfFighters,
  },
];

const fighterMeasures: Measure<FighterResult>[] = [
  { heading: "Str", explanation: "Strength", read: ({ strength }) => strength },
  { heading: "Fit", explanation: "Fitness", read: ({ fitness }) => fitness },
  { heading: "Int", explanation: "Intelligence", read: ({ intelligence }) => intelligence },
  { heading: "Agg", explanation: "Aggression", read: ({ aggression }) => aggression },
  { heading: "Pub", explanation: "Publicity", read: ({ publicity }) => publicity },
  {
    heading: "Won",
    explanation: "Fights won, out of all their fights",
    read: ({ numberOfWins }) => numberOfWins,
    write: (wins, { numberOfFights }) => `${wins}/${numberOfFights}`,
  },
];

function writeMoney(amount: number): string {
  return `${amount < 0 ? "−" : ""}$${Math.abs(amount).toLocaleString("en-US")}`;
}

export function ManagerResults({
  managers,
  winnerId,
  playerId,
}: {
  managers: ManagerResult[];
  winnerId: string | undefined;
  playerId: string | undefined;
}) {
  return (
    <ResultsTable
      className={styles.managers}
      title="Managers"
      people={managers}
      everybody={managers}
      measures={managerMeasures}
      describePerson={({ id, name, portrait, hasGivenUp }) => ({
        name,
        portrait,
        detail: [id === winnerId && "Winner", id === playerId && "You", hasGivenUp && "Gave up"]
          .filter(Boolean)
          .join(" · "),
        isOut: hasGivenUp,
      })}
    />
  );
}

const mostFightersInOneColumn = 10;

// Every fighter, with whoever they fought for.
export function FighterResults({
  results: { fighters, managers },
  hasTwoColumns,
}: {
  results: GameResults;
  hasTwoColumns: boolean;
}) {
  const half = Math.ceil(fighters.length / 2);
  const columns =
    hasTwoColumns && fighters.length > mostFightersInOneColumn
      ? [fighters.slice(0, half), fighters.slice(half)]
      : [fighters];

  function describeDetail({ managerId, isDead }: FighterResult): string {
    const manager = managers.find(({ id }) => id === managerId);
    return [isDead && "Dead", manager?.name ?? (!isDead && "No manager")]
      .filter(Boolean)
      .join(" · ");
  }

  return (
    <div className={styles.fighters}>
      {columns.map((fightersInColumn, index) => (
        <ResultsTable
          key={index}
          title={index === 0 ? "Fighters" : "More"}
          people={fightersInColumn}
          everybody={fighters}
          measures={fighterMeasures}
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
      ))}
    </div>
  );
}

function ResultsTable<Person extends { id: string }>({
  title,
  people,
  everybody,
  measures,
  describePerson,
  isFirstOfGroup,
  className = "",
}: {
  title: string;
  people: Person[];
  // Whom the bars compare with.
  everybody: Person[];
  measures: Measure<Person>[];
  describePerson(person: Person): {
    name: string;
    portrait: PortraitName | null;
    detail: string;
    isOut: boolean;
  };
  isFirstOfGroup?(person: Person, previous: Person | undefined): boolean;
  className?: string;
}) {
  const highestValues = measures.map(({ read }) => Math.max(0, ...everybody.map(read)));

  return (
    <table
      className={`${styles.table} ${className}`}
      style={{ "--rows": people.length } as CSSProperties}
    >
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
