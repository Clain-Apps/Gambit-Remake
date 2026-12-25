import { useEffect, useRef, useState } from "react";
import { GamePicture } from "@/client/ui/game-picture";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { PublicityRating } from "@/client/ui/in-game/publicity-rating/publicity-rating";
import { betSizeLabels, betSizes, calculateStake } from "@/shared-game-rules/betting-rules";
import { isBattleRoyale } from "@/shared-game-rules/fight-sizes";
import type { RankedFighter } from "@/shared-types/game/fighter";
import type { Bet, BetSize } from "@/shared-types/game/manager-command";
import styles from "./next-fight.module.scss";
import { useOffice } from "./office-context";
import { fighterCardPicture } from "./pictures/office-pictures";
import { jobSeekerPictures } from "./pictures/job-seeker-pictures";
import { isSameBet, useBetting, type Betting } from "./use-betting";

const rowsInSight = 4;

// The website on the office monitor: who fights next, and your one bet. A name or a face opens that
// fighter. A size places the bet or moves it in one press, and pressing your bet again cancels it.
export function NextFight() {
  const { gameView, openPage } = useOffice();
  const { weekFighters, office } = gameView;
  const betting = useBetting();
  const layout = chooseLayout(weekFighters.length);

  return (
    <section className={styles.nextFight} data-layout={layout} aria-label="Next fight">
      <header className={styles.siteHeader}>
        <h2 className={styles.siteTitle}>
          {isBattleRoyale(weekFighters.length) ? "Battle Royale" : "Next Fight Fighters"}
        </h2>
        <button
          type="button"
          className={styles.scheduleLink}
          onClick={() => openPage({ name: "schedule" })}
        >
          Schedule ›
        </button>
      </header>

      <p className={styles.stakeKey}>
        {betSizes.map((size) => (
          <span key={size}>
            {betSizeLabels[size]} ~${calculateStake(office.money, size)}
          </span>
        ))}
      </p>

      {layout === "list" ? (
        <ScrollingFighters fighters={weekFighters} betting={betting} />
      ) : (
        <ul className={styles.fighters}>
          {weekFighters.map((fighter) => (
            <FighterToBackOrInspect key={fighter.id} fighter={fighter} betting={betting} />
          ))}
        </ul>
      )}

      <p role="status" className="visually-hidden">
        {betting.statusText}
      </p>
      {betting.refusal !== "" && (
        <p role="alert" className={styles.refusal}>
          {betting.refusal}
        </p>
      )}
    </section>
  );
}

function chooseLayout(fighterCount: number): "cards" | "grid" | "list" {
  if (fighterCount <= 3) return "cards";
  return fighterCount === 4 ? "grid" : "list";
}

// Phones hide their own scrollbars, so this one is drawn, and the range says how many there are.
function ScrollingFighters({ fighters, betting }: { fighters: RankedFighter[]; betting: Betting }) {
  const listReference = useRef<HTMLUListElement>(null);
  const [rowsScrolledPast, setRowsScrolledPast] = useState(0);
  const firstInSight = Math.round(rowsScrolledPast) + 1;
  const lastInSight = Math.min(firstInSight + rowsInSight - 1, fighters.length);

  // A bet further down is in sight when the office comes back.
  useEffect(() => {
    const list = listReference.current;
    const backedRow = list?.querySelector<HTMLElement>("[data-backed]");
    if (!list || !backedRow) return;
    const isBelow = backedRow.offsetTop + backedRow.offsetHeight > list.clientHeight;
    if (isBelow) list.scrollTop = backedRow.offsetTop;
  }, []);

  return (
    <>
      <p className={styles.range}>
        {firstInSight}–{lastInSight} of {fighters.length}
      </p>
      <ul
        ref={listReference}
        className={styles.fighters}
        onScroll={({ currentTarget: { scrollTop, scrollHeight } }) =>
          setRowsScrolledPast((scrollTop / scrollHeight) * fighters.length)
        }
      >
        {fighters.map((fighter) => (
          <FighterToBackOrInspect key={fighter.id} fighter={fighter} betting={betting} />
        ))}
      </ul>
      <div className={styles.scrollTrack} aria-hidden="true">
        <div
          className={styles.scrollThumb}
          style={{
            top: `${(rowsScrolledPast / fighters.length) * 100}%`,
            height: `${(rowsInSight / fighters.length) * 100}%`,
          }}
        />
      </div>
    </>
  );
}

function FighterToBackOrInspect({
  fighter: { id, name, portrait, publicity },
  betting,
}: {
  fighter: RankedFighter;
  betting: Betting;
}) {
  const { gameView, openPage } = useOffice();
  const { bet, money, hasGivenUp, fighters } = gameView.office;
  const isYours = fighters.some((fighter) => fighter.id === id && fighter.isYours);

  return (
    <li className={styles.fighter} data-backed={bet?.fighterId === id || undefined}>
      <button
        type="button"
        className={styles.fighterRecord}
        onClick={() => openPage({ name: "fighter", fighterId: id })}
      >
        <GamePicture image={fighterCardPicture} className={styles.cardConcrete} />
        <Portrait portrait={portrait} name={name} className={styles.fighterPortrait} />
        <span className={styles.fighterName}>{name}</span>
        <PublicityRating publicity={publicity} className={styles.publicity} />
        {isYours && (
          <GamePicture
            image={jobSeekerPictures.Fighter}
            alt="your fighter"
            className={styles.yourFighter}
          />
        )}
      </button>

      <div className={styles.betSizes}>
        {betSizes.map((size) => {
          const thisBet: Bet = { fighterId: id, size };
          return (
            <button
              key={size}
              type="button"
              className={styles.betSize}
              aria-pressed={isSameBet(bet, thisBet)}
              data-pending={isSameBet(betting.changingBet, thisBet) || undefined}
              disabled={hasGivenUp}
              aria-label={`${describePress(bet, thisBet)} on ${name}, about $${calculateStake(money, size)}`}
              onClick={() => betting.pressBet(thisBet)}
            >
              {betSizeLabels[size][0]}
            </button>
          );
        })}
      </div>
    </li>
  );
}

function describePress(acceptedBet: Bet | null, pressedBet: Bet): string {
  const betName = `${nameSize(pressedBet.size)} bet`;
  if (acceptedBet === null) return `Place ${betName}`;
  return isSameBet(acceptedBet, pressedBet) ? `Cancel ${betName}` : `Change to ${betName}`;
}

function nameSize(size: BetSize): string {
  return betSizeLabels[size].toLowerCase();
}
