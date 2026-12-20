import type { NewsItem } from "@/shared-types/game/player-game-view";

export function PreFightNews({ preFightNews }: { preFightNews: NewsItem[] }) {
  return (
    <af-panel>
      <af-heading level="2">Pre-fight news</af-heading>
      <ul>
        {preFightNews.map((newsItem) => (
          <li key={newsItem.id}>
            <strong>{newsItem.headline}</strong> {newsItem.message}
          </li>
        ))}
      </ul>
    </af-panel>
  );
}
