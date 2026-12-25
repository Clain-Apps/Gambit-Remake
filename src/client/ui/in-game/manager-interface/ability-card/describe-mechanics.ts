import {
  abilityDefinitions,
  gameEndingRules,
  tournamentFighterCount,
  victoryGoals,
  type GameEndingAbilityName,
} from "@/shared-game-rules/ability-definitions";
import {
  attackChancePerSkill,
  calculateAttackChance,
  calculateChanceOfGuilt,
  calculateChanceToNoticeCrime,
  calculateDrugIncome,
  calculateSentence,
  calculateTrainingProgress,
  countFighterFactsLearned,
  drugIncome,
  fighterFactsLearned,
  guardedAttackChance,
  guiltChances,
  lowestAcceptableShares,
  noticeCrimeChances,
  overdoseChances,
  poisonEffectChances,
  trainingProgressPerGain,
  unguardedAttackChances,
  weighOffer,
  type AttackAbilityName,
} from "@/shared-game-rules/ability-outcomes";
import { winningsRules } from "@/shared-game-rules/betting-rules";
import { weeksScheduledAhead } from "@/shared-game-rules/fight-sizes";
import { countFactsLeftToLearn } from "@/shared-game-rules/explain-order-block";
import {
  calculateFightBonus,
  countBookingTickets,
  countPublicityGained,
  fightBonusRules,
  maximumPublicity,
  weeksPerPointLost,
} from "@/shared-game-rules/publicity-rules";
import {
  calculateSinisterStrength,
  calculateTotalSkill,
  type Performer,
  type Target,
} from "@/shared-game-rules/find-people";
import type { RequestedContract } from "@/shared-types/game/contract";
import type { Evidence } from "@/shared-types/game/manager-office";
import type { AbilityName } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { countWeeks } from "../contract-text";

export type Mechanics = {
  heading: string;
  rows: { label: string; value: string }[];
  notes: string[];
  // Crimes, losses and other things to know before confirming.
  risks: string[];
};

export type AbilityChoices = {
  gameView: PlayerGameView;
  performer: Performer | undefined;
  target: Target | undefined;
  weeklyPay: number | null;
  evidence: Evidence[];
};

const attackerSkills = [1, 2, 3];
const crimeRisk = "Illegal: a watching agent may get evidence, even if it fails.";

// How an ability works, with the real numbers for whoever has been chosen so far. What the player
// cannot know, such as whether a fighter is guarded, is only ever an "if".
export function describeMechanics(abilityName: AbilityName, choices: AbilityChoices): Mechanics {
  switch (abilityName) {
    case "assault-fighter":
    case "poison-fighter":
    case "murder-fighter":
      return describeAttack(abilityName, choices);
    case "train-fighter":
      return describeTraining(choices);
    case "research-fighter":
      return describeResearch(choices);
    case "investigate-manager":
      return describeInvestigation(choices);
    case "promote-fighter":
      return describePromotion(choices);
    case "guard-fighter":
      return describeGuarding(choices);
    case "dope-fighter":
      return describeDoping();
    case "take-a-dive":
      return describeDive();
    case "do-surveillance":
      return describeSurveillance(choices);
    case "prosecute-manager":
      return describeProsecution(choices);
    case "sell-drugs":
      return describeDrugSale(choices);
    case "offer-contract":
      return describeOffer(choices);
    case "wealth-victory":
    case "sinister-victory":
    case "domination-victory":
    case "give-up":
      return describeGameEnding(abilityName, choices);
  }
}

function describeAttack(abilityName: AttackAbilityName, { performer }: AbilityChoices): Mechanics {
  const skill = performer?.skill;
  const rows =
    skill == null
      ? [
          {
            label: "If unguarded",
            value: `${unguardedAttackChances[abilityName]}%, +${attackChancePerSkill} per skill`,
          },
          {
            label: "If guarded",
            value: `${guardedAttackChance}%, +${attackChancePerSkill} per skill`,
          },
        ]
      : [
          { label: "If unguarded", value: describeChance(abilityName, skill, 0) },
          { label: "If total guard skill is 1", value: describeChance(abilityName, skill, 1) },
          { label: "If total guard skill is 2", value: describeChance(abilityName, skill, 2) },
        ];
  const newsNote = "A success or a block makes the news, without your name.";
  const guardNote = `Each guard skill takes away ${attackChancePerSkill} points.`;
  const { sickness, hallucination, death } = poisonEffectChances;

  switch (abilityName) {
    case "assault-fighter":
      return {
        heading: "Success chance",
        rows,
        notes: [`${guardNote} An injured fighter is weaker, slower and easier to hurt.`],
        risks: [crimeRisk, "Wasted if they are already injured.", newsNote],
      };
    case "poison-fighter":
      return {
        heading: "Success chance",
        rows,
        notes: [
          `${guardNote} If it works: ${sickness}% sick, ${hallucination}% hallucinating, ${death}% dead. Illness lasts this week.`,
        ],
        risks: [crimeRisk, "Wasted if they already have the same symptoms.", newsNote],
      };
    case "murder-fighter":
      return {
        heading: "Success chance",
        rows,
        notes: [`${guardNote} A murdered fighter never comes back.`],
        risks: [`${crimeRisk} Murder has the heaviest sentence.`, newsNote],
      };
  }
}

function describeChance(
  abilityName: AttackAbilityName,
  attackerSkill: number,
  totalGuardSkill: number,
): string {
  return `${calculateAttackChance(abilityName, attackerSkill, totalGuardSkill)}%`;
}

function describeTraining({ performer }: AbilityChoices): Mechanics {
  return {
    heading: "Training progress",
    rows:
      performer === undefined
        ? [
            { label: "You", value: `+${countPoints(calculateTrainingProgress(null))}` },
            { label: "Trainer", value: "+1 point per skill" },
          ]
        : [
            {
              label: `${nameSource(performer)} ${performer.isManager ? "add" : "adds"}`,
              value: `+${countPoints(calculateTrainingProgress(performer.skill))}`,
            },
          ],
    notes: [
      `Every ${trainingProgressPerGain} points permanently adds 1 to strength or fitness, at random. Unused progress carries over.`,
    ],
    risks: [
      "You can train each fighter once a week. A gain makes the news if they fight this week.",
    ],
  };
}

function describeResearch({ gameView, performer, target }: AbilityChoices): Mechanics {
  const { byManager, byScout, byAgent } = fighterFactsLearned;
  const left = target && countFactsLeftToLearn(gameView, target);
  return {
    heading: "Facts learned",
    rows: [
      ...(performer === undefined
        ? [
            { label: "You", value: String(byManager) },
            { label: "Talent Scout", value: `${byScout} + skill` },
            { label: "Private Agent", value: `${byAgent} + skill` },
          ]
        : [
            {
              label: `${nameSource(performer)} ${performer.isManager ? "learn" : "learns"}`,
              value: String(Math.min(countFactsLearnedBy(performer), left ?? Infinity)),
            },
          ]),
      ...(left === undefined ? [] : [{ label: "Not yet learned this week", value: String(left) }]),
    ],
    notes: [
      "Random, out of strength, fitness, intelligence, aggression, fights, wins, publicity and manager. Never one you learned this week.",
    ],
    risks: ["Always works, and nobody is told. Facts can change after you learn them."],
  };
}

function countFactsLearnedBy({ role, skill }: Performer): number {
  return countFighterFactsLearned(skill === null ? null : { profession: role, skill });
}

function describeInvestigation({ gameView, performer, target }: AbilityChoices): Mechanics {
  const left = target && countFactsLeftToLearn(gameView, target);
  const skill = performer?.skill;
  return {
    heading: "Facts learned",
    rows: [
      skill == null
        ? { label: "Private Agent", value: "1 per skill" }
        : {
            label: `${performer?.name} learns`,
            value: String(Math.min(skill, left ?? skill)),
          },
      ...(left === undefined ? [] : [{ label: "Not yet learned this week", value: String(left) }]),
    ],
    notes: [
      "Random, out of money, debt, employees, fighters, evidence and recent activity. Never one you learned this week.",
    ],
    risks: ["Always works, and the rival is not told. Facts can change after you learn them."],
  };
}

function describePromotion({ gameView, performer, target }: AbilityChoices): Mechanics {
  const fighter = target?.kind === "fighter" ? target.fighter : undefined;
  const publicity = fighter?.publicity ?? 0;
  const skill = performer?.skill;
  const gain = skill == null ? 1 : countPublicityGained(publicity, skill);
  const isKnown = skill != null && fighter !== undefined;
  const { weekFighters } = gameView;
  const isInFight = weekFighters.some(({ id }) => id === fighter?.id);
  const promotedFighters = weekFighters.map(({ id, publicity: current }) => ({
    publicity: id === fighter?.id ? current + gain : current,
  }));
  const timesAsLikely = countBookingTickets(publicity + gain) / countBookingTickets(publicity);
  return {
    heading: "Publicity",
    rows: [
      ...(fighter === undefined
        ? []
        : [{ label: `${fighter.name} has`, value: `${publicity} of ${maximumPublicity}` }]),
      {
        label: skill == null ? "Promoter" : `${performer?.name} adds`,
        value: skill == null ? "+1 per skill" : `+${gain}`,
      },
      {
        label: isKnown ? "Their fights pay" : "Their fights pay, per point",
        value: `+${fightBonusRules.percentagePerPublicity * gain}%`,
      },
      ...(isKnown && isInFight
        ? [
            {
              label: "This week's fight",
              value: `+${calculateFightBonus(weekFighters)}% → +${calculateFightBonus(promotedFighters)}%`,
            },
          ]
        : []),
    ],
    notes: [
      `${isKnown ? `This makes ${fighter.name} about ${Number(timesAsLikely.toFixed(1))} times as likely to be drawn for a fight` : `One point makes an unknown fighter ${countBookingTickets(1)} times as likely to be drawn for a fight`}. Fights are drawn ${weeksScheduledAhead} weeks ahead, so look at the schedule too.`,
      `A fight pays at most ${fightBonusRules.maximumPercentage}% more. Publicity stops at ${maximumPublicity}. Losing a fight costs 1, and so do ${weeksPerPointLost} weeks without a promotion or a fight.`,
    ],
    risks: [
      "The fight pays more whoever wins, so a rival who backs the winner gains too. Everyone reads about it before the fight.",
    ],
  };
}

function describeGuarding({ performer }: AbilityChoices): Mechanics {
  const guardSkill = performer?.skill;
  const weakestAttack = Math.min(
    ...Object.values(unguardedAttackChances).map((chance) => chance + attackChancePerSkill),
  );
  return {
    heading: guardSkill == null ? "Attacks on a guarded fighter" : "Attack success with this guard",
    rows:
      guardSkill == null
        ? [
            { label: "Any attacker", value: `${guardedAttackChance}%` },
            { label: "Per attacker skill", value: `+${attackChancePerSkill} points` },
            { label: "Per guard skill", value: `−${attackChancePerSkill} points` },
          ]
        : attackerSkills.map((attackerSkill) => ({
            label: `If the attacker has skill ${attackerSkill}`,
            // The same for every kind of attack once there is a guard.
            value: describeChance("assault-fighter", attackerSkill, guardSkill),
          })),
    notes: [
      `Without a guard, an attack succeeds at least ${weakestAttack}% of the time. More guards add their skill together. Lasts until the week ends.`,
    ],
    risks: ["Covers assault, poison and murder, but not doping. A blocked attack makes the news."],
  };
}

function describeDoping(): Mechanics {
  const { ordinary, whenAlreadyDoped } = overdoseChances;
  return {
    heading: "Chance of a deadly overdose",
    rows: [
      { label: "Usually", value: `${ordinary}%` },
      { label: "If already doped this week", value: `${whenAlreadyDoped}%` },
    ],
    notes: [
      "If they live, they are stronger, fitter and more aggressive in this week's fight, and keep +1 aggression for good. Guards do not stop it.",
    ],
    risks: [
      "Illegal. A watching agent may get evidence.",
      "Always makes the news, without your name. An overdose is permanent, even for your own fighter.",
    ],
  };
}

function describeDive(): Mechanics {
  return {
    heading: "In the fight",
    rows: [
      { label: "Attacks", value: "Holds back" },
      { label: "Speed", value: "Half" },
      { label: "Once worn down", value: "Goes down" },
    ],
    notes: [
      "They will probably lose, but it is not certain. Only this week's fight is affected, and it does not make the news.",
    ],
    risks: [
      `If they lose, you miss the $${winningsRules.ownedWinnerAmount} or more you earn when your fighter wins. But you can bet on somebody else.`,
    ],
  };
}

function describeSurveillance({ performer }: AbilityChoices): Mechanics {
  const skill = performer?.skill;
  return {
    heading: "Chance to catch each crime",
    rows: [
      skill == null
        ? {
            label: "Private Agent",
            value: `${noticeCrimeChances.base}%, +${noticeCrimeChances.perSkill} per skill`,
          }
        : { label: performer?.name ?? "", value: `${calculateChanceToNoticeCrime(skill)}%` },
    ],
    notes: [
      "Watch a rival for crimes they commit, or a fighter for crimes against them. Each one caught becomes evidence. Lasts all week.",
    ],
    risks: [
      "You learn nothing if there is no crime, and your own crimes do not count.",
      "Only the last agent watching the same person counts, whoever sent them.",
    ],
  };
}

function describeProsecution({ gameView, evidence }: AbilityChoices): Mechanics {
  const yourSkill = calculateTotalSkill(gameView.office.employees, "Lawyer");
  const { fineShare, weeksInJail } = calculateSentence(evidence.map(({ crime }) => crime));
  return {
    heading: "Chance to prove each crime",
    rows: [
      ...[0, 1, 2].map((theirSkill) => ({
        label: `If their lawyers total ${theirSkill}`,
        value: `${calculateChanceOfGuilt(yourSkill, theirSkill)}%`,
      })),
      ...(evidence.length === 0
        ? []
        : [
            {
              label: "If all is proven",
              value: `${Math.round(fineShare * 100)}% fine, ${weeksInJail === 0 ? "no jail" : `${countWeeks(weeksInJail)} jail`}`,
            },
          ]),
    ],
    notes: [
      `Your lawyers total ${yourSkill}. Each point of theirs takes away ${guiltChances.perLawyerSkill} points. You get the fine, a share of their cash. Jail also costs them their thugs, hitmen and dealers.`,
    ],
    risks: ["The evidence is used up, win or lose. The lawsuit makes the news with your name."],
  };
}

function describeDrugSale({ performer }: AbilityChoices): Mechanics {
  const skill = performer?.skill;
  return {
    heading: "Income",
    rows:
      skill == null
        ? [
            { label: "Only dealer selling", value: `$${calculateDrugIncome(0, 1)}` },
            { label: "Per skill", value: `+$${drugIncome.perSkill}` },
            { label: "Per other dealer selling", value: `−$${drugIncome.lostPerSeller}` },
          ]
        : [0, 1, 2].map((others) => ({
            label:
              others === 0
                ? "If nobody else sells"
                : `If ${others} other ${others === 1 ? "dealer sells" : "dealers sell"}`,
            value: `$${calculateDrugIncome(skill, others + 1)}`,
          })),
    notes: ["Paid after the fight. Your own other dealers count too."],
    risks: ["Illegal. An agent watching you may get evidence."],
  };
}

function describeOffer({ target, weeklyPay }: AbilityChoices): Mechanics {
  const requestedPay = target && readRequestedContract(target)?.weeklyPay;
  const isWeighable = requestedPay !== undefined && weeklyPay !== null && weeklyPay > 0;
  const { sharesMet, percentage } = isWeighable
    ? weighOffer(weeklyPay, requestedPay)
    : { sharesMet: 0, percentage: 0 };
  return {
    heading: "Their minimum wage",
    rows: isWeighable
      ? [
          {
            label: `You meet ${sharesMet} of ${lowestAcceptableShares.length} possible`,
            value: `${percentage}% chance`,
          },
        ]
      : [],
    notes: [
      "Random: 50%, 60%, 70%, 80%, 90% or 100% of their ask. The two ends are half as likely.",
      "Enough is not a win yet: the highest offer wins, and ties are random.",
    ],
    risks: ["If hired, first pay is due at this week's end. They start next week."],
  };
}

export function readRequestedContract(target: Target): RequestedContract | null {
  switch (target.kind) {
    case "fighter":
      return target.fighter.requestedContract;
    case "job-seeker":
      return target.jobSeeker.requestedContract;
    case "rival":
      return null;
  }
}

function describeGameEnding(
  abilityName: GameEndingAbilityName,
  { gameView }: AbilityChoices,
): Mechanics {
  const { effect, risk } = gameEndingRules[abilityName];
  const goal = abilityName === "give-up" ? [] : [victoryGoals[abilityName]];
  return {
    heading: abilityName === "give-up" ? "What happens" : "How it is decided",
    rows: abilityName === "give-up" ? [] : listVictoryRequirements(abilityName, gameView),
    notes: [...goal, effect],
    risks: [risk],
  };
}

// What it takes, and how far along you are. Nothing here is about a rival, whose side of it is secret.
function listVictoryRequirements(
  abilityName: Exclude<GameEndingAbilityName, "give-up">,
  { office, weekNumber }: PlayerGameView,
): Mechanics["rows"] {
  const { moneyCost, availableFromWeek = 1 } = abilityDefinitions[abilityName];
  const hasPaid = office.orders.some((order) => order.abilityName === abilityName);
  const { money, employees } = office;
  const moneyLeft = hasPaid ? money : money - moneyCost;

  const ownStrength = {
    "wealth-victory": {
      label: "Your total lawyer skill (1 or more)",
      value: String(calculateTotalSkill(employees, "Lawyer")),
    },
    "sinister-victory": {
      label: "Your gang strength (with a Hitman)",
      value: String(calculateSinisterStrength(employees)),
    },
    "domination-victory": {
      label: `${tournamentFighterCount} fighters under contract`,
      value: office.hasEnoughFightersForTournament ? "Met" : "Not yet",
    },
  }[abilityName];

  return [
    {
      label: `Week ${availableFromWeek} or later`,
      value: weekNumber >= availableFromWeek ? "Met" : `Week ${weekNumber} now`,
    },
    ownStrength,
    {
      label: "Your cash after paying",
      value: moneyLeft >= 0 ? `$${moneyLeft}` : `$${-moneyLeft} short`,
    },
  ];
}

export function nameSource({ isManager, name }: Performer): string {
  return isManager ? "You" : name;
}

function countPoints(numberOfPoints: number): string {
  return numberOfPoints === 1 ? "1 point" : `${numberOfPoints} points`;
}
