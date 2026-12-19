export function PreFightNews({ preFightNews }: { preFightNews: string[] }) {
  return (
    <af-panel>
      <af-heading level="2">Pre-fight news</af-heading>
      <ul>
        {preFightNews.map((newsItem) => (
          <li key={newsItem}>{newsItem}</li>
        ))}
      </ul>
    </af-panel>
  );
}
