import { ArtPlaceholder } from "@/client/ui/art-placeholder";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { useSharedClock } from "@/client/ui/in-game/use-shared-clock";
import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { courtCaseSeconds } from "@/shared-game-rules/cinematic-lengths";
import type { CourtCasePlayback, CourtSide } from "@/shared-types/game/court-case";
import styles from "./court-case-screen.module.scss";

// Everybody watches a lawsuit being tried. It opens the same way however it ends, and then gives the
// verdict on each charge. The film is still to come.
export function CourtCaseScreen({ courtCase }: { courtCase: CourtCasePlayback }) {
  const seconds = useSharedClock(courtCase) / 1000;
  const { prosecution, defence, charges } = courtCase;
  const { opening, perCharge } = courtCaseSeconds;
  // How many charges have been read out, and how many of those have a verdict.
  const numberRead = Math.min(charges.length, Math.ceil((seconds - opening) / perCharge));
  const numberDecided = Math.floor((seconds - opening - perCharge / 2) / perCharge) + 1;
  const isOver = seconds >= opening + perCharge * charges.length;
  const isGuilty = charges.some(({ isProven }) => isProven);

  return (
    <section className={styles.court} aria-label="Court case">
      <h2>The court is in session</h2>
      <ArtPlaceholder name="Court film" className={styles.film} />
      <div className={styles.sides}>
        <Side heading="Prosecution" side={prosecution} />
        <Side heading="Defence" side={defence} />
      </div>
      <ul className={styles.charges} aria-label="Charges" aria-live="polite">
        {charges.slice(0, Math.max(0, numberRead)).map(({ crime, isProven }, index) => (
          <li key={index}>
            <span>{abilityDefinitions[crime].label}</span>
            {index < numberDecided && (
              <strong data-guilty={isProven || undefined}>
                {isProven ? "Guilty" : "Not guilty"}
              </strong>
            )}
          </li>
        ))}
      </ul>
      {isOver && (
        <p className={styles.verdict} data-guilty={isGuilty || undefined} role="status">
          {isGuilty
            ? `${defence.manager.name} is found guilty`
            : `${defence.manager.name} walks free`}
        </p>
      )}
    </section>
  );
}

function Side({ heading, side: { manager, lawyers } }: { heading: string; side: CourtSide }) {
  return (
    <div className={styles.side}>
      <h3>{heading}</h3>
      <Portrait portrait={manager.portrait} name={manager.name} className={styles.manager} />
      <strong>{manager.name}</strong>
      <ul aria-label={`Lawyers of ${manager.name}`}>
        {lawyers.map(({ id, name, portrait }) => (
          <li key={id}>
            <Portrait portrait={portrait} name={name} className={styles.lawyer} />
            <span>{name}</span>
          </li>
        ))}
        {lawyers.length === 0 && <li>No lawyer</li>}
      </ul>
    </div>
  );
}
