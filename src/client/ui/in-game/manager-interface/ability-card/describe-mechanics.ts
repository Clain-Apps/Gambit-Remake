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
  fighterFactsLearned,
  guardedAttackChance,
  guiltChances,
  lowestAcceptableShares,
  noticeCrimeChances,
  noticeFollowerChance,
  overdoseChances,
  poisonEffectChances,
  trainingProgressPerGain,
  unguardedAttackChances,
  weeksUntilTrial,
  weighOffer,
  type AttackAbilityName,
} from "@/shared-game-rules/ability-outcomes";
import { winningsRules } from "@/shared-game-rules/betting-rules";
import { weeksScheduledAhead } from "@/shared-game-rules/fight-sizes";
import { countFactsLeftToLearn, predictExhaustion } from "@/shared-game-rules/explain-order-block";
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
import {
  calculatePrice,
  competingDealerCount,
  drugSaleWeeks,
  murderWeeks,
  stakeoutWeeks,
  weeksUntilVictoryIsDecided,
} from "@/shared-game-rules/long-jobs";
import {
  addTrainingExhaustion,
  calculateTrainingInjuryChance,
  recoverFromExhaustion,
  trainingRules,
} from "@/shared-game-rules/training-rules";
import type { RequestedContract } from "@/shared-types/game/contract";
import type { FighterRecord } from "@/shared-types/game/fighter";
import type { Evidence } from "@/shared-types/game/manager-office";
import type { AbilityName } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { countWeeks } from "../contract-text";
import { describeFightWeek, findNextFightWeek } from "../find-next-fight";
import { conditionWinRates } from "../how-the-game-works/stat-effects";

export type Mechanics = {
  heading: string;
  rows: { label: string; value: string }[];
  // How it works, one point at a time.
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
const followerNote = `Each week there is a ${noticeFollowerChance}% chance that their manager notices somebody following them, but not whether it is a Private Agent or a Hitman.`;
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
  const attackNotes = [
    "It happens before the fight. The Thug, Agent or Hitman you send makes one attempt.",
    `Every point of their skill adds ${attackChancePerSkill}%. A guard brings the chance down to ${guardedAttackChance}%, and every point of guard skill takes away another ${attackChancePerSkill}%.`,
  ];
  const { sickness, hallucination, death } = poisonEffectChances;

  switch (abilityName) {
    case "assault-fighter":
      return {
        heading: "Success chance",
        rows,
        notes: [
          ...attackNotes,
          `An injured fighter has a quarter less strength and fitness, starts with 35% less stamina and takes 20% more damage. Against an equal they win ${conditionWinRates.injured}% of the time.`,
          "The injury is gone next week.",
        ],
        risks: [crimeRisk, "Wasted if they are already injured.", newsNote],
      };
    case "poison-fighter":
      return {
        heading: "Success chance",
        rows,
        notes: [
          ...attackNotes,
          `If it works: ${sickness}% sick, ${hallucination}% hallucinating, ${death}% dead.`,
          `Sick: weaker, half the energy, and doubles over during the fight. Against an equal they win ${conditionWinRates.sick}% of the time.`,
          `Hallucinating: fights things that are not there. Against an equal they win ${conditionWinRates.hallucinating}% of the time.`,
          "Both are gone next week.",
        ],
        risks: [crimeRisk, "Wasted if they already have the same symptoms.", newsNote],
      };
    case "murder-fighter":
      return {
        heading: "Success chance",
        rows,
        notes: [
          `A Hitman follows the fighter for up to ${countWeeks(murderWeeks)}, and strikes once. Every week is equally likely, before the fight, and the first one counts.`,
          attackNotes[1],
          "Only guards who are there that week help, so the manager has to keep paying for them.",
          followerNote,
          "A murdered fighter is out of the game for good, and their manager loses them. A fight that week goes on without them.",
        ],
        risks: [
          `${crimeRisk} Murder has the heaviest sentence.`,
          "The Hitman does nothing else until it is over.",
          newsNote,
        ],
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

function describeTraining({ gameView, performer, target }: AbilityChoices): Mechanics {
  const { recoveredEachWeek, exhaustionPerSession, furtherWeeksInjured } = trainingRules;
  const fighter = target?.kind === "fighter" && target.fighter.isYours ? target.fighter : undefined;
  return {
    heading: "This session",
    rows: [
      ...(performer === undefined
        ? [
            { label: "You", value: `+${countPoints(calculateTrainingProgress(null))}` },
            { label: "Trainer", value: "+1 point per skill" },
          ]
        : [
            {
              label: `${nameSource(performer)} ${performer.isManager ? "add" : "adds"}`,
              value: `+${countPoints(calculateTrainingProgress(performer.skill))}`,
            },
          ]),
      ...(fighter === undefined ? [] : listTrainingEffects(gameView, fighter)),
    ],
    notes: [
      `Every ${trainingProgressPerGain} points add 1 to strength or fitness for good, at random. Unused points carry over.`,
      `You can train the same fighter as often as you have people and time for it, but every session makes them ${exhaustionPerSession}% more exhausted. They recover ${recoveredEachWeek}% at the start of every week.`,
      `An exhausted fighter is weaker and slower and starts the fight with less stamina and energy. Against an equal they win ${conditionWinRates.exhausted25}% of the time when 25% exhausted, ${conditionWinRates.exhausted50}% at 50% and ${conditionWinRates.exhausted100}% at 100%.`,
      `The more exhausted they already are, the likelier an injury. It lasts this week and the next ${furtherWeeksInjured}, and that session gains nothing.`,
      "So train hard while their next fight is weeks away, and stop in time. Look at the schedule.",
    ],
    risks: [
      "Training in the week of the fight gains about as much as it costs.",
      "A gain or an injury makes the news if they fight this week.",
    ],
  };
}

function listTrainingEffects(gameView: PlayerGameView, fighter: FighterRecord): Mechanics["rows"] {
  const before = predictExhaustion(gameView, fighter);
  const after = addTrainingExhaustion(before);
  const fightWeek = findNextFightWeek(gameView, fighter.id);
  return [
    { label: "Exhaustion", value: `${before}% → ${after}%` },
    { label: "Chance of an injury", value: `${calculateTrainingInjuryChance(before)}%` },
    {
      label: "Next fight",
      value: fightWeek === null ? "Not on the schedule" : describeFightWeek(fightWeek, gameView),
    },
    ...(fightWeek === null
      ? []
      : [
          {
            label: "Exhaustion in that fight",
            value: `${recoverFromExhaustion(after, fightWeek - gameView.weekNumber)}%`,
          },
        ]),
  ];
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
      "The facts are picked at random out of strength, fitness, intelligence, aggression, fights, wins and manager. Never one you already learned this week.",
      "They go on the fighter's card, with the week you learned them. How the Game Works says what each one does.",
      "Learn who is likely to win before you bet, or who is worth signing.",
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
      "The facts are picked at random out of money, debt, employees, fighters, evidence and recent activity. Never one you already learned this week.",
      "They go on the rival's card, with the week you learned them.",
      "Their evidence shows what they could take you to court for. Their lawyers, thugs and hitmen show how close they are to winning.",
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
      `Starts right away and lasts until the week ends. Without a guard, an attack succeeds at least ${weakestAttack}% of the time.`,
      "More guards on the same fighter add their skill together, whoever sent them.",
      "You can guard any fighter, also one you only bet on.",
    ],
    risks: [
      "It covers assault, poison and murder, but not doping.",
      "A blocked attack makes the news.",
    ],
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
      `If they live, they get about a third more strength and a fifth more fitness, plus 1 of each, and 3 more aggression in this week's fight. Against an equal they win ${conditionWinRates.doped}% of the time.`,
      "They keep 1 of that aggression for good.",
      "It works on any fighter in this week's fight, so you can dope whoever you bet on. Guards do not stop it.",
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
      "Your fighter hardly attacks, moves at half speed, and seldom blocks or dodges. Once they have lost about half their stamina, the next hit puts them down.",
      "Against one opponent they nearly always lose. In a crowd somebody else may go down first.",
      "Only this week's fight is affected, and it does not make the news.",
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
      `Watch a rival to catch the crimes they order, or a fighter to catch crimes against them. It lasts ${countWeeks(stakeoutWeeks)}, this week included.`,
      "You hear about every crime as soon as it is caught, and get a report at the end.",
      "Doping, assault, poison, murder and selling drugs are crimes. Failed attempts count too.",
      "Every crime caught goes into your evidence folder, which a Lawyer can take to court.",
    ],
    risks: [
      "You learn nothing if there is no crime, and your own crimes do not count.",
      "The agent does nothing else until it is over.",
      `A rival never notices that you watch them. For a fighter: ${followerNote.charAt(0).toLowerCase()}${followerNote.slice(1)}`,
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
      `The trial is at the end of week ${gameView.weekNumber + weeksUntilTrial}. Until then you can add evidence to the lawsuit, free, in your evidence folder.`,
      `Each piece is judged separately: ${guiltChances.base}%, plus ${guiltChances.perLawyerSkill}% for every point your lawyers have, minus ${guiltChances.perLawyerSkill}% for every point theirs have. Yours total ${yourSkill} now, but what counts is who you both employ at the trial.`,
      "You get the fine, a share of all their cash. Every further crime proven adds less.",
      "In jail they have no time of their own, and their thugs, hitmen and dealers leave them.",
    ],
    risks: [
      "The evidence is used up, win or lose.",
      "Your lawyer works on this until the trial, and does nothing else.",
      "Everyone reads about the lawsuit, with your name. The accused knows the week of the trial, and has time to hire lawyers.",
      "One lawsuit at a time against the same rival.",
    ],
  };
}

function describeDrugSale({ performer, gameView }: AbilityChoices): Mechanics {
  const lastWeek = gameView.weekNumber + drugSaleWeeks - 1;
  const { moneyCost } = abilityDefinitions["sell-drugs"];
  const skills = performer?.skill == null ? [1, 2, 3] : [performer.skill];
  return {
    heading: "What comes back",
    rows: skills.map((skill) => {
      const income = calculateDrugIncome(skill);
      return {
        label: `Dealer with skill ${skill}`,
        value: `$${income} ($${income - moneyCost} profit)`,
      };
    }),
    notes: [
      `Your dealer takes the $${moneyCost} along, and is back with the profit at the end of week ${lastWeek - 1}.`,
      `If ${competingDealerCount} or more dealers are selling by then, whoever they work for, it takes until the end of week ${lastWeek}. The money stays the same.`,
    ],
    risks: [
      "Illegal. An agent watching you may get evidence in every week that your dealer is away.",
      "The dealer does nothing else until they are back.",
      "If you go to jail in the meantime, the dealer is gone, and so is the money.",
    ],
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
      "Everybody secretly has a minimum: 50%, 60%, 70%, 80%, 90% or 100% of what they ask. The two ends are half as likely.",
      "All offers are opened at the end of the week. Of those that are enough the highest wins, and ties are random. Nobody sees what a rival offered.",
      "You pay the weekly wage every week until the contract ends. In its last week you can offer a fighter a new one. An employee can only stay if they ask to.",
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
    notes: [
      ...goal,
      effect,
      ...(abilityName === "give-up"
        ? []
        : [
            `Everybody hears about it when this stage ends. It is decided in week ${gameView.weekNumber + weeksUntilVictoryIsDecided}, before the fight, with what everybody has then.`,
          ]),
    ],
    risks: [risk],
  };
}

// What it takes, and how far along you are. Nothing here is about a rival, whose side of it is secret.
function listVictoryRequirements(
  abilityName: Exclude<GameEndingAbilityName, "give-up">,
  { office, weekNumber, playerId, announcedVictoryAttempts }: PlayerGameView,
): Mechanics["rows"] {
  const { availableFromWeek = 1 } = abilityDefinitions[abilityName];
  const hasPaid =
    office.orders.some((order) => order.abilityName === abilityName) ||
    announcedVictoryAttempts.some(
      ({ kind, manager }) => abilityName === `${kind}-victory` && manager.id === playerId,
    );
  const { money, employees } = office;
  const moneyLeft = hasPaid ? money : money - calculatePrice(employees, abilityName, null);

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
