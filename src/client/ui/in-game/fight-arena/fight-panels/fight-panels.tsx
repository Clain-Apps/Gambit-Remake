import type { FightRecording } from "@/shared-types/game/fight-recording";
import type { RankedFighter } from "@/shared-types/game/fighter";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { readFighterAt } from "../read-fight-at";
import { FighterPanel } from "./fighter-panel";
import styles from "./fight-panels.module.scss";
import { ManagerBets } from "./manager-bets";

export type FightSide = "left" | "right";

// What a manager knows while they watch: who bet on whom, and what they have learned about the
// fighters. fight-arena.module.scss places these around the fight.
export function FightPanels({
  gameView,
  recording,
}: {
  gameView: PlayerGameView;
  recording: FightRecording;
}) {
  const fighters = orderFromLeftToRight(gameView.weekFighters, recording);
  const leftCount = Math.ceil(fighters.length / 2);
  const isDuel = fighters.length === 2;
  // Two fighters have a colour each, in their own panel and on the bets. More have only their names.
  function findSide(fighterId: string): FightSide | undefined {
    if (!isDuel) return undefined;
    return fighters[0].id === fighterId ? "left" : "right";
  }

  function drawPanels(shownFighters: RankedFighter[]) {
    return shownFighters.map((fighter) => (
      <FighterPanel
        key={fighter.id}
        fighter={fighter}
        record={gameView.office.fighters.find(({ id }) => id === fighter.id)}
        weekNumber={gameView.weekNumber}
        gameMode={gameView.gameMode}
        side={findSide(fighter.id)}
      />
    ));
  }

  return (
    <>
      <ManagerBets
        managers={gameView.players}
        bets={gameView.revealedBets}
        fighters={fighters}
        playerId={gameView.playerId}
        findSide={findSide}
      />
      <section
        className={styles.fighters}
        data-has-more={fighters.length > 2 || undefined}
        aria-label="What you know about the fighters"
      >
        <div className={styles.leftFighters}>{drawPanels(fighters.slice(0, leftCount))}</div>
        <div className={styles.rightFighters}>{drawPanels(fighters.slice(leftCount))}</div>
      </section>
    </>
  );
}

// By where they stand when the fight starts, so that a panel is on its fighter's side. Whoever died
// before the fight is not in it, and comes last.
function orderFromLeftToRight(
  fighters: RankedFighter[],
  recording: FightRecording,
): RankedFighter[] {
  function readStartingPlace({ id }: RankedFighter): number {
    const fighter = recording.fighters.find((other) => other.id === id);
    return fighter === undefined ? Number.MAX_VALUE : readFighterAt(fighter, 0).x;
  }
  return fighters.toSorted((one, other) => readStartingPlace(one) - readStartingPlace(other));
}
