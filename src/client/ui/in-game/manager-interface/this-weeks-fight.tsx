import { useRef, useState } from "react";
import { createRandomId } from "@/client/server-communications/create-random-id";
import { GamePicture } from "@/client/ui/game-picture";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import {
  betSizeLabels,
  betSizePercentages,
  betSizes,
  calculateFighterMultiplier,
  calculateStake,
  winningsRules,
} from "@/shared-game-rules/betting-rules";
import type { ManagerDecision } from "@/shared-types/game/manager-command";
import { useOffice } from "./office-context";
import styles from "./office-scene.module.scss";
import { PersonButton } from "./person-button";
import { bannerPictures, officeIcons } from "./pictures/office-pictures";

type BetRequest = { number: number; description: string };

// The home view, on the office monitor: who is fighting, and your one bet. Each size button places
// the bet in one press.
export function ThisWeeksFight() {
  const { gameView, sendDecision, openPage } = useOffice();
  const { weekFighters, weekNumber, office } = gameView;
  const { bet, money } = office;
  const [pendingRequest, setPendingRequest] = useState<BetRequest | null>(null);
  const [refusal, setRefusal] = useState("");
  const latestRequestNumber = useRef(0);

  async function sendBet(decision: ManagerDecision, description: string): Promise<void> {
    latestRequestNumber.current += 1;
    const number = latestRequestNumber.current;
    setPendingRequest({ number, description });
    setRefusal("");
    const answer = await sendDecision(decision, createRandomId());
    // After several quick presses, only the last one is still of interest.
    if (number !== latestRequestNumber.current) return;
    setPendingRequest(null);
    if (!answer.isAccepted) setRefusal(`${description} was not accepted. ${answer.reason}`);
  }

  const backedFighter = weekFighters.find(({ id }) => id === bet?.fighterId);

  return (
    <section className={styles.circuit} aria-labelledby="this-weeks-fight-title">
      <p className={styles.browserBar} aria-hidden="true">
        <span>←</span> <span>→</span> <span>⟳</span>
        <span className={styles.address}>circuit.local</span>
      </p>

      <header className={styles.circuitMasthead}>
        <GamePicture image={bannerPictures.tonight} className={styles.circuitBanner} />
        <p className={styles.circuitLogo} aria-hidden="true">
          Circuit
        </p>
        <h2 id="this-weeks-fight-title" className={styles.fightHeadline}>
          <span className="visually-hidden">This week&rsquo;s fight: </span>
          Tonight <span aria-hidden="true">/</span> Week {weekNumber}
        </h2>
        <button
          type="button"
          className={styles.circuitLink}
          onClick={() => openPage({ name: "schedule" })}
        >
          Schedule ›
        </button>
      </header>

      <p className="visually-hidden">
        Press a fighter&rsquo;s name to see what you know about them. Press a size to bet.
      </p>

      <ul className={styles.fightCard} aria-label="Fighters this week">
        {weekFighters.map((fighter) => (
          <li key={fighter.id} className={styles.fighterCard}>
            <Portrait
              portrait={fighter.portrait}
              name={fighter.name}
              className={styles.fighterPortrait}
            />
            <PersonButton
              kind="fighter"
              id={fighter.id}
              name={fighter.name}
              className={styles.fighterName}
            />
            <span className={styles.betButtons}>
              {betSizes.map((size) => {
                const isAccepted = bet?.fighterId === fighter.id && bet.size === size;
                const sizeLabel = betSizeLabels[size];
                return (
                  <button
                    key={size}
                    type="button"
                    className={styles.betButton}
                    aria-pressed={isAccepted}
                    disabled={office.hasGivenUp}
                    aria-label={`${sizeLabel} bet on ${fighter.name}, about $${calculateStake(money, size)}`}
                    onClick={() =>
                      void sendBet(
                        { kind: "place-bet", fighterId: fighter.id, size },
                        `${sizeLabel} on ${fighter.name}`,
                      )
                    }
                  >
                    <GamePicture image={officeIcons.chips[size]} className={styles.betChips} />
                    {sizeLabel[0]}
                    {isAccepted && <span aria-hidden="true">✓</span>}
                  </button>
                );
              })}
            </span>
          </li>
        ))}
      </ul>

      <ul className={styles.stakeGuide} aria-label="Stakes">
        {betSizes.map((size) => (
          <li key={size}>
            {betSizeLabels[size]} {betSizePercentages[size]}% ≈ ${calculateStake(money, size)}
          </li>
        ))}
      </ul>

      <div className={styles.betBar}>
        <p role="status" className={styles.betStatus}>
          {bet !== null && backedFighter !== undefined ? (
            <>
              <span className="visually-hidden">Accepted bet: </span>
              <strong>
                {backedFighter.name} · {betSizeLabels[bet.size]}
              </strong>
              <span className={styles.betEstimate}>
                , an estimated ${calculateStake(money, bet.size)}
              </span>
            </>
          ) : (
            "You have no bet this week."
          )}
          {pendingRequest !== null && ` Sending: ${pendingRequest.description}…`}
        </p>
        {bet !== null && !office.hasGivenUp && (
          <button
            type="button"
            className={styles.betBarButton}
            onClick={() => void sendBet({ kind: "remove-bet" }, "Removing your bet")}
          >
            Remove bet
          </button>
        )}
        <details className={styles.howBetsPay}>
          <summary>How bets pay ›</summary>
          <p>
            Nothing is taken now. When the fight ends, the stake is taken from whatever money you
            have then. A win pays ${winningsRules.baseAmount} plus {winningsRules.stakeMultiplier}{" "}
            times the stake plus ${winningsRules.amountPerPublicity} per point of the
            fighters&rsquo; total publicity, all multiplied by{" "}
            {Number(calculateFighterMultiplier(weekFighters.length).toFixed(2))} for this
            week&rsquo;s {weekFighters.length} fighters. Managing the winner earns at least $
            {winningsRules.ownedWinnerAmount}, with or without a bet. Rivals see who you backed and
            the size on fight day, but never the amount.
          </p>
          <p>
            The fight is still a placeholder that picks a living fighter at random, so nobody is a
            favourite.
          </p>
        </details>
      </div>
      {refusal !== "" && (
        <p role="alert" className={styles.refusal}>
          {refusal}
        </p>
      )}
    </section>
  );
}
