import type { CSSProperties } from "react";
import type { Newspaper } from "@/shared-types/game/newspaper";
import { newspaperPicture } from "./news-pictures";
import { NewsPhotograph } from "./news-photograph";
import styles from "./pre-fight-news.module.scss";

// The papers lying underneath, as where they moved to and how far they are turned.
const papersUnderneath = [
  "translate(2.7%, -0.8%) rotate(6deg)",
  "translate(2.4%, 1%) rotate(5.3deg)",
  "translate(-1.6%, -0.8%) rotate(-3.5deg)",
  "translate(-1.2%, 1%) rotate(-2.7deg)",
  "translate(1.5%, -0.8%) rotate(3.3deg)",
];

// Reports that fit before the paper has to grow.
const reportsOnSquarePaper = 3;

export function PreFightNews({
  newspaper,
  weekNumber,
}: {
  newspaper: Newspaper;
  weekNumber: number;
}) {
  const { id, headline, fighter, reports } = newspaper;
  const paperStyle: CSSProperties = {
    borderImageSource: `url("${newspaperPicture.attributes.src}")`,
  };
  const pileStyle = {
    "--further-reports": Math.max(0, reports.length - reportsOnSquarePaper),
  } as CSSProperties;

  return (
    <section className={styles.preFightNews} aria-label="Pre-fight news" aria-live="polite">
      <div className={styles.pile} style={pileStyle}>
        {papersUnderneath.map((transform) => (
          <div
            key={transform}
            className={styles.paperUnderneath}
            style={{ ...paperStyle, transform }}
          />
        ))}
        <article key={id} className={styles.paper} style={paperStyle}>
          <p className={styles.week}>Week {weekNumber}</p>
          <h2 className={styles.headline}>{headline}</h2>
          <ul className={reports.length === 1 ? styles.oneReport : styles.severalReports}>
            {reports.map(({ event, message }) => (
              <li key={event}>
                <NewsPhotograph event={event} fighter={fighter} />
                <p>{message}</p>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
