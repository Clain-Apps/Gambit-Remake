import type { NewsItem } from "@/shared-types/game/player-game-view";
import styles from "./in-game.module.scss";

export function PreFightNews({ preFightNews }: { preFightNews: NewsItem[] }) {
  return (
    <section className={styles.stageSheet}>
      <h2>Pre-fight news</h2>
      <ul>
        {preFightNews.map((newsItem) => (
          <li key={newsItem.id}>
            <strong>{newsItem.headline}</strong> {newsItem.message}
          </li>
        ))}
      </ul>
    </section>
  );
}
