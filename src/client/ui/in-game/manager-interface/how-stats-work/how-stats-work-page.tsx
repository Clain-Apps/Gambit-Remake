import type { ReactNode } from "react";
import { calculateFighterMultiplier, winningsRules } from "@/shared-game-rules/betting-rules";
import { battleRoyaleRules, weeksScheduledAhead } from "@/shared-game-rules/fight-sizes";
import {
  countBookingTickets,
  fightBonusRules,
  maximumPublicity,
  weeksPerPointLost,
} from "@/shared-game-rules/publicity-rules";
import sharedStyles from "../manager-interface.module.scss";
import { PageTitle } from "../page-title";
import styles from "./how-stats-work-page.module.scss";
import { effectsOfOnePoint, winRates } from "./stat-effects";

const { strength, fitness, aggression } = effectsOfOnePoint;

// What every number on a fighter's card does, with the real values.
export function HowStatsWorkPage() {
  return (
    <>
      <header className={sharedStyles.cardHeader}>
        <PageTitle>How Stats Work</PageTitle>
        <p>
          The first four decide how a fighter fights. Percentages are for one extra point on an
          ordinary fighter: 3 in everything, and 5 intelligence. Duels are against that same
          ordinary fighter.
        </p>
      </header>

      <Stat name="Strength" summary="Hits harder, lasts longer and blocks more.">
        <li>
          <strong>Damage:</strong> about {strength.damage}% more from every punch and kick. A kick
          does twice a punch.
        </li>
        <li>
          <strong>Stamina:</strong> {strength.stamina}% more. They are knocked out when it runs out.
        </li>
        <li>
          <strong>Blocking:</strong> the stronger they are than their attacker, the more they block.
        </li>
        <li>
          <strong>Speed:</strong> {-strength.speed}% slower.
        </li>
        <li>
          <strong>In a duel:</strong> with 5 instead of 3, they win {winRates.strength5}% of the
          time.
        </li>
      </Stat>

      <Stat name="Fitness" summary="Moves faster, dodges more and recovers better.">
        <li>
          <strong>Speed:</strong> {fitness.speed}% faster on their feet, and slightly quicker with
          every move.
        </li>
        <li>
          <strong>Dodging:</strong> the fitter they are than their attacker, the more they dodge.
        </li>
        <li>
          <strong>Stamina:</strong> {fitness.stamina}% more, and {fitness.staminaPerRest}% more back
          from each rest. Rests are shorter too.
        </li>
        <li>
          <strong>Energy:</strong> comes back {fitness.energyRegained}% faster. Attacks and running
          use it up, and without it hits are weaker and slower.
        </li>
        <li>
          <strong>In a duel:</strong> with 5 instead of 3, they win {winRates.fitness5}% of the
          time.
        </li>
      </Stat>

      <Stat name="Intelligence" summary="Makes better choices, but adds no power or speed.">
        <li>
          <strong>Timing:</strong> guards when an attack is coming, then hits back while the
          opponent is open.
        </li>
        <li>
          <strong>Resting:</strong> rests when it is safe. A stupid fighter kneels down in front of
          an opponent.
        </li>
        <li>
          <strong>Crowds:</strong> looks behind, avoids being surrounded, and goes for whoever is
          worn out or facing away.
        </li>
        <li>
          <strong>Memory:</strong> remembers where unseen opponents were for 0.9 seconds longer per
          point.
        </li>
        <li>
          <strong>In a duel:</strong> with 10 they win {winRates.intelligence10}% of the time, and
          with 1 only {winRates.intelligence1}%.
        </li>
      </Stat>

      <Stat name="Aggression" summary="Attacks more and guards less. 3 is ordinary.">
        <li>
          <strong>Every point:</strong> {aggression.damage}% more damage, {aggression.speed}% faster
          on their feet, and attacks {-aggression.attackTime}% quicker.
        </li>
        <li>
          <strong>Rampages:</strong> more likely after taking a hit or landing a kick. For 5 seconds
          they hit harder and move faster, but never guard or rest.
        </li>
        <li>
          <strong>Above 3:</strong> seldom guards, retreats or looks behind. Good one on one, but
          little help in a crowd.
        </li>
        <li>
          <strong>Below 3:</strong> often just stands there when it is time to attack.
        </li>
        <li>
          <strong>In a duel:</strong> with 8 they win {winRates.aggression8}% of the time, and with
          1 only {winRates.aggression1}%.
        </li>
      </Stat>

      <Stat
        name="Publicity"
        summary="Everyone can see it. It does nothing during a fight, but brings fights and money."
      >
        <li>
          <strong>Bigger fights:</strong> each point of every fighter makes the whole fight pay{" "}
          {fightBonusRules.percentagePerPublicity}% more, whoever wins, up to{" "}
          {fightBonusRules.maximumPercentage}%.
        </li>
        <li>
          <strong>Getting booked:</strong> with 1 point they are {countBookingTickets(1)} times as
          likely to be drawn for a fight as an unknown fighter, and with {maximumPublicity} they are{" "}
          {countBookingTickets(maximumPublicity)} times as likely. Fights are drawn{" "}
          {weeksScheduledAhead} weeks ahead, and nobody fights two weeks in a row.
        </li>
        <li>
          <strong>Raising it:</strong> a Promoter adds their skill each time, up to{" "}
          {maximumPublicity}.
        </li>
        <li>
          <strong>Losing it:</strong> a lost fight costs 1 point, and so do {weeksPerPointLost}{" "}
          weeks without a promotion or a fight.
        </li>
      </Stat>

      <Stat name="Betting" summary="Your stake is taken when the fight ends, not when you bet.">
        <li>
          <strong>A win pays:</strong> ${winningsRules.baseAmount} plus{" "}
          {winningsRules.stakeMultiplier} times your stake.
        </li>
        <li>
          <strong>More fighters, more money:</strong> that is multiplied by{" "}
          {calculateFighterMultiplier(2)} with two fighters, {calculateFighterMultiplier(3)} with
          three and {calculateFighterMultiplier(4)} with four. A battle royale of{" "}
          {battleRoyaleRules.fighterCount} pays{" "}
          {Number(calculateFighterMultiplier(battleRoyaleRules.fighterCount).toFixed(1))} times.
        </li>
        <li>
          <strong>On fight day:</strong> rivals see who you backed and the size, but never the
          amount.
        </li>
      </Stat>

      <Stat
        name="Managing the winner"
        summary="Your own fighter always pays you more than anybody else."
      >
        <li>
          <strong>Prize:</strong> ${winningsRules.ownedWinnerAmount} when they win, without a bet.
        </li>
        <li>
          <strong>Your own bet:</strong> pays {winningsRules.ownFighterMultiplier} times as much.
        </li>
        <li>
          <strong>Rivals&rsquo; bets:</strong> you take {winningsRules.managersCutPercentage}% of
          whatever they win on your fighter.
        </li>
      </Stat>
    </>
  );
}

function Stat({ name, summary, children }: { name: string; summary: string; children: ReactNode }) {
  return (
    <section className={`${sharedStyles.cardSection} ${styles.stat}`}>
      <h3>{name}</h3>
      <p>{summary}</p>
      <ul>{children}</ul>
    </section>
  );
}
