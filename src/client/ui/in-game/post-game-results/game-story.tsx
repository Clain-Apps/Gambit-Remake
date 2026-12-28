import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { GameResults } from "@/shared-types/game/game-results";
import { MoneyChart } from "./money-chart";
import { pickHighlights } from "./pick-highlights";
import styles from "./post-game-results.module.scss";

// How the whole game went.
export function GameStory({ results }: { results: GameResults }) {
  return (
    <div className={styles.story}>
      <MoneyChart managers={results.managers} />
      <ul className={styles.highlights}>
        {pickHighlights(results).map(({ title, name, portrait, detail }) => (
          <li key={title}>
            <Portrait portrait={portrait} name={name} className={styles.highlightFace} />
            <span>
              <small>{title}</small>
              <strong>{name}</strong>
              {detail}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
