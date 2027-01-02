import type { CSSProperties } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { betSizeLabels, betSizes } from "@/shared-game-rules/betting-rules";
import type { FighterIdentity } from "@/shared-types/game/fighter";
import type { BetSize } from "@/shared-types/game/manager-command";
import type { RevealedBet } from "@/shared-types/game/player-game-view";
import type { ManagerIdentity } from "@/shared-types/game/win-conditions";
import type { FightSide } from "./fight-panels";
import styles from "./manager-bets.module.scss";

// Every manager, with the size of their bet and who it is on, or that they have none.
export function ManagerBets({
  managers,
  bets,
  fighters,
  playerId,
  findSide,
}: {
  managers: ManagerIdentity[];
  bets: RevealedBet[];
  fighters: FighterIdentity[];
  playerId: string;
  findSide(fighterId: string): FightSide | undefined;
}) {
  return (
    <ul
      className={styles.managers}
      style={
        {
          "--manager-count": managers.length,
          // An upright phone has room for four beside each other.
          "--upright-columns":
            managers.length <= 4 ? managers.length : Math.ceil(managers.length / 2),
        } as CSSProperties
      }
      aria-label="Managers and their bets"
    >
      {managers.map(({ id, name, portrait }) => {
        const bet = bets.find((other) => other.playerId === id);
        const fighter = fighters.find((other) => other.id === bet?.fighterId);
        return (
          <li
            key={id}
            className={styles.manager}
            data-has-bet={bet !== undefined || undefined}
            data-side={bet && findSide(bet.fighterId)}
          >
            <Portrait portrait={portrait} name={name} className={styles.portrait} />
            <span className={styles.name}>{id === playerId ? "You" : name}</span>
            {bet === undefined ? (
              <span className={styles.noBet}>No bet</span>
            ) : (
              <>
                <span className={styles.size}>
                  <SizeBars size={bet.size} />
                  {betSizeLabels[bet.size]}
                </span>
                <span className={styles.backedFighter}>on {fighter?.name}</span>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// One, two or three bars, to tell the sizes apart at a glance.
function SizeBars({ size }: { size: BetSize }) {
  return (
    <span className={styles.sizeBars} aria-hidden="true">
      {betSizes.map((barSize, index) => (
        <i key={barSize} data-filled={index <= betSizes.indexOf(size) || undefined} />
      ))}
    </span>
  );
}
