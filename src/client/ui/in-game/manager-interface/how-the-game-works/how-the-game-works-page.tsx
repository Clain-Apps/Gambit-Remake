import type { ReactNode } from "react";
import {
  guiltChances,
  noticeFollowerChance,
  personalOfferChances,
  weeksUntilTrial,
} from "@/shared-game-rules/ability-outcomes";
import {
  drugSaleWeeks,
  murderWeeks,
  stakeoutWeeks,
  weeksUntilVictoryIsDecided,
} from "@/shared-game-rules/long-jobs";
import { calculateFighterMultiplier, winningsRules } from "@/shared-game-rules/betting-rules";
import {
  battleRoyaleRules,
  weeksOfRestAfterFight,
  weeksScheduledAhead,
} from "@/shared-game-rules/fight-sizes";
import {
  countBookingTickets,
  fightBonusRules,
  maximumPublicity,
  weeksPerPointLost,
} from "@/shared-game-rules/publicity-rules";
import { calculateTrainingInjuryChance, trainingRules } from "@/shared-game-rules/training-rules";
import sharedStyles from "../manager-interface.module.scss";
import { PageTitle } from "../page-title";
import styles from "./how-the-game-works-page.module.scss";
import { conditionWinRates, effectsOfOnePoint, winRates } from "./stat-effects";

const { strength, fitness, aggression } = effectsOfOnePoint;

// What every number on a fighter's card does, with the real values.
export function HowTheGameWorksPage() {
  return (
    <>
      <header className={sharedStyles.cardHeader}>
        <PageTitle>How the Game Works</PageTitle>
        <p>
          Press a line to read more. Percentages are for one extra point on an ordinary fighter: 3
          in everything, and 5 intelligence. Duels are against that same ordinary fighter, so half
          of them would be an even fight.
        </p>
      </header>

      <Topic title="How a fighter fights" />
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
        name="Stamina"
        summary="How much more a fighter can take. At zero they are knocked out."
      >
        <li>
          <strong>Losing it:</strong> every punch and kick that lands takes some, and an injured
          fighter loses 20% more.
        </li>
        <li>
          <strong>Getting it back:</strong> only by resting, which leaves them open.
        </li>
      </Stat>

      <Stat name="Energy" summary="Runs from 0 to 10, and is spent on attacks and running.">
        <li>
          <strong>Cost:</strong> 3 for a punch and 4 for a kick. It comes back by itself, and faster
          at rest.
        </li>
        <li>
          <strong>Low energy:</strong> weaker, slower attacks, and in the end they have to stop and
          catch their breath.
        </li>
      </Stat>

      <Stat name="Spirit" summary="Their courage in this fight, from 0 to 5. It starts at 3.">
        <li>
          <strong>High:</strong> goes up when their attacks land, and makes them bolder.
        </li>
        <li>
          <strong>Low:</strong> goes down when they are hit, and makes them keep away.
        </li>
      </Stat>

      <Stat name="Blocking and dodging" summary="The two ways of not getting hurt.">
        <li>
          <strong>Blocking</strong> works best against punches and comes from strength.{" "}
          <strong>Dodging</strong> works best against kicks and comes from fitness.
        </li>
        <li>
          <strong>Guarding:</strong> a fighter with their guard up stops far more.
        </li>
        <li>
          <strong>From behind:</strong> nothing can be blocked or dodged.
        </li>
        <li>
          <strong>Openings:</strong> after any attack the attacker is open for a moment, longest
          after a kick that missed.
        </li>
      </Stat>

      <Topic title="What changes a fighter before a fight" />
      <Stat name="Doped" summary="Much stronger for this week's fight, at the risk of an overdose.">
        <li>
          <strong>Effect:</strong> 30% more strength plus 1 point, 20% more fitness plus 0.8 of a
          point, and 3 more aggression.
        </li>
        <DuelResult percentage={conditionWinRates.doped} />
      </Stat>
      <Stat name="Injured" summary="The worst shape to fight in.">
        <li>
          <strong>Effect:</strong> 25% less strength and fitness, 35% less stamina, and every hit
          hurts 20% more.
        </li>
        <li>
          <strong>From an assault</strong> it lasts for this week&rsquo;s fight.{" "}
          <strong>From training</strong> it lasts for {trainingRules.furtherWeeksInjured} more weeks
          as well.
        </li>
        <DuelResult percentage={conditionWinRates.injured} />
      </Stat>
      <Stat name="Sick" summary="Poisoned. Stops to throw up in the middle of the fight.">
        <li>
          <strong>Effect:</strong> 10% less strength and fitness, half the energy, less aggression
          and less spirit.
        </li>
        <DuelResult percentage={conditionWinRates.sick} />
      </Stat>
      <Stat name="Hallucinating" summary="Poisoned. Sees things that are not there.">
        <li>
          <strong>Effect:</strong> in spells of 4 seconds they lose 60% of their intelligence.
        </li>
        <DuelResult percentage={conditionWinRates.hallucinating} />
      </Stat>
      <Stat name="Taking a dive" summary="Loses on purpose, for the manager who asked for it.">
        <li>
          <strong>Effect:</strong> no aggression, half the speed, hardly blocks or dodges, and goes
          down with half their stamina left.
        </li>
      </Stat>
      <Stat name="Exhausted" summary="Worn out by training. Hits weaker, tires sooner.">
        <li>
          <strong>In a duel they win:</strong> {conditionWinRates.exhausted25}% at 25% exhaustion,{" "}
          {conditionWinRates.exhausted50}% at 50%, {conditionWinRates.exhausted75}% at 75% and{" "}
          {conditionWinRates.exhausted100}% at 100%.
        </li>
        <li>
          <strong>Recovering:</strong> {trainingRules.recoveredEachWeek}% goes away each week.
        </li>
      </Stat>
      <Stat name="Training" summary="Builds a fighter up for good, but wears them out for now.">
        <li>
          <strong>Every session:</strong> adds {trainingRules.exhaustionPerSession}% exhaustion, and
          you can train as often as you have people for it, until they are at{" "}
          {trainingRules.maximumExhaustion}%.
        </li>
        <li>
          <strong>Injuries:</strong> {trainingRules.injuryChance.whenFresh}% risk when fresh, and up
          to{" "}
          {calculateTrainingInjuryChance(
            trainingRules.maximumExhaustion - trainingRules.exhaustionPerSession,
          )}
          % when nearly worn out.
        </li>
        <li>
          <strong>Look at the schedule:</strong> train hard while their fight is weeks away, and
          stop in time for them to recover.
        </li>
      </Stat>

      <Topic title="Fights, money and court" />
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
          {weeksScheduledAhead} weeks ahead, and whoever fights is left out of the next{" "}
          {weeksOfRestAfterFight} weeks.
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

      <Stat name="Lawsuits" summary="Evidence of a crime can fine a rival or put them in jail.">
        <li>
          <strong>Evidence:</strong> a Private Agent who watches somebody may catch every crime they
          are part of.
        </li>
        <li>
          <strong>The trial</strong> is {weeksUntilTrial} weeks after you sue. Until then you can
          add more evidence, and they can hire lawyers.
        </li>
        <li>
          <strong>Each crime</strong> is proven with a {guiltChances.base}% chance, and{" "}
          {guiltChances.perLawyerSkill}% more or less for every point your lawyers are better or
          worse than theirs.
        </li>
      </Stat>
      <Stat name="Long jobs" summary="Some work takes weeks. The schedule says when it ends.">
        <li>
          <strong>How long:</strong> surveillance takes {stakeoutWeeks} weeks, a murder up to{" "}
          {murderWeeks}, selling drugs {drugSaleWeeks - 1} or {drugSaleWeeks}, and a trial is{" "}
          {weeksUntilTrial} weeks after the lawsuit. Whoever is on it does nothing else. Everything
          else takes 1 week.
        </li>
        <li>
          <strong>Contracts:</strong> if theirs ends too soon, they stay for the job, and the price
          goes up by their wages for those weeks.
        </li>
        <li>
          <strong>Being followed:</strong> each week there is a {noticeFollowerChance}% chance you
          hear that somebody follows your fighter. A guard stops a Hitman, but not a Private Agent.
        </li>
      </Stat>
      <Stat name="Keeping staff" summary="An employee can only stay if they ask to.">
        <li>
          <strong>Final week:</strong> {personalOfferChances.toStay}% of them ask to stay. The phone
          tells you, and you accept on their card.
        </li>
        <li>
          <strong>Later:</strong> somebody who used to work for you may come back, and offer
          themselves to you alone.
        </li>
      </Stat>
      <Stat name="Winning" summary="Everybody hears about an attempt before it is decided.">
        <li>
          <strong>Announced:</strong> it is decided {weeksUntilVictoryIsDecided} weeks later, before
          the fight, with the money and staff everybody has then.
        </li>
        <li>
          <strong>Stopping one:</strong> until then, if anybody who can help is free, they look for
          work: a Lawyer against a Wealth Victory, a Thug or Hitman against a Sinister Victory.
        </li>
      </Stat>
      <Stat name="A week" summary="Your options, the news, then the fight.">
        <li>
          <strong>Your options:</strong> bet, hire and give orders. Most orders are carried out when
          everybody is ready or the time is up, and each card says when.
        </li>
        <li>
          <strong>The news</strong> tells everybody what happened, and then the fight starts.
        </li>
        <li>
          <strong>Afterwards:</strong> bets are paid, trials are held, and wages and loans fall due.
        </li>
      </Stat>
    </>
  );
}

function Topic({ title }: { title: string }) {
  return <h3 className={styles.topic}>{title}</h3>;
}

function DuelResult({ percentage }: { percentage: number }) {
  return (
    <li>
      <strong>In a duel:</strong> they win {percentage}% of the time.
    </li>
  );
}

function Stat({ name, summary, children }: { name: string; summary: string; children: ReactNode }) {
  return (
    <details className={styles.stat}>
      <summary>
        <strong>{name}</strong>
        <span>{summary}</span>
      </summary>
      <ul>{children}</ul>
    </details>
  );
}
