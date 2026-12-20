import { betSizeLabels } from "@/shared-game-rules/betting-rules";
import type { PastFight, PlayerGameView } from "@/shared-types/game/player-game-view";

// Placeholder: shows the result only, with no fight on screen.
export function FightArena({ fight, gameView }: { fight: PastFight; gameView: PlayerGameView }) {
  const { players, weekFighters, weekNumber, revealedBets, office } = gameView;
  const yourMoneyResults = office.activity.filter(
    (entry) => entry.weekNumber === weekNumber && entry.kind === "money",
  );

  return (
    <af-panel>
      <af-heading level="2">Fight day</af-heading>
      <p>{fight.fighters.map((fighter) => fighter.name).join(" vs ")}</p>
      {fight.winner === null ? (
        <p>The fight was a draw.</p>
      ) : (
        <p>
          Winner: <strong>{fight.winner.name}</strong>
        </p>
      )}

      <af-heading level="3">Bets</af-heading>
      <ul>
        {players.map((player) => {
          const bet = revealedBets.find(({ playerId }) => playerId === player.id);
          const fighter = weekFighters.find(({ id }) => id === bet?.fighterId);
          return (
            <li key={player.id}>
              {player.name}:{" "}
              {bet && fighter ? `${betSizeLabels[bet.size]} on ${fighter.name}` : "no bet"}
            </li>
          );
        })}
      </ul>

      <af-heading level="3">Your money this week</af-heading>
      {yourMoneyResults.length === 0 ? (
        <p>Nothing changed. You have ${office.money}.</p>
      ) : (
        <ul>
          {yourMoneyResults.map((entry) => (
            <li key={entry.id}>{entry.message}</li>
          ))}
        </ul>
      )}
    </af-panel>
  );
}
