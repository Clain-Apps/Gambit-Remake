import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import {
  findPerformer,
  findTarget,
  type Performer,
  type Target,
} from "@/shared-game-rules/find-people";
import type { AbilityName } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { describeTerms } from "../contract-text";
import { FightsThisWeekMark } from "../fist-marks";
import { PageTitle } from "../page-title";
import styles from "./ability-card.module.scss";
import { nameSource } from "./describe-mechanics";
import type { ParticipantRole } from "./resolve-participant";

// Everybody who can fill one side of the ability. One press chooses them and returns to the card.
export function ParticipantPicker({
  gameView,
  abilityName,
  role,
  optionIds,
  chosenId,
  otherName,
  onChoose,
}: {
  gameView: PlayerGameView;
  abilityName: AbilityName;
  role: ParticipantRole;
  optionIds: string[];
  chosenId: string | undefined;
  // Who is on the other side, when that is known.
  otherName: string | undefined;
  onChoose(personId: string): void;
}) {
  const { label } = abilityDefinitions[abilityName];

  return (
    <div className={styles.picker}>
      <PageTitle>Select {role}</PageTitle>
      <p className={styles.pickerContext}>
        {otherName === undefined ? label : `${label} · ${otherName}`}
      </p>
      {optionIds.length === 0 && <p>Nobody can be chosen any more.</p>}
      <ul className={styles.options}>
        {optionIds.map((id) => {
          const option =
            role === "source"
              ? describePerformer(findPerformer(gameView, id))
              : describeTarget(gameView, abilityName, findTarget(gameView, id));
          return (
            option && (
              <li key={id}>
                <button type="button" aria-pressed={id === chosenId} onClick={() => onChoose(id)}>
                  <Portrait portrait={option.portrait} name={option.name} className={styles.face} />
                  <span className={styles.optionText}>
                    <strong>{option.name}</strong>
                    {option.details.map((detail) => (
                      <span key={detail}>{detail}</span>
                    ))}
                  </span>
                  <FightsThisWeekMark fighterId={id} className={styles.optionMark} />
                </button>
              </li>
            )
          );
        })}
      </ul>
    </div>
  );
}

function describePerformer(performer: Performer | undefined) {
  if (performer === undefined) return undefined;
  const { portrait, role, skill, timeRemaining, timeCapacity } = performer;
  return {
    name: nameSource(performer),
    portrait,
    details: [
      ...(skill === null ? [] : [`${role} · Skill ${skill}`]),
      `${timeRemaining} of ${timeCapacity} ${timeCapacity === 1 ? "action" : "actions"} free`,
    ],
  };
}

function describeTarget(
  gameView: PlayerGameView,
  abilityName: AbilityName,
  target: Target | undefined,
) {
  if (target === undefined) return undefined;
  const { name, portrait } = target;
  return { name, portrait, details: listTargetDetails(gameView, abilityName, target) };
}

// What tells one target from another, out of what the player already knows.
function listTargetDetails(
  { office }: PlayerGameView,
  abilityName: AbilityName,
  target: Target,
): string[] {
  if (target.kind === "rival") {
    const pieces = office.evidence.filter(({ accusedId }) => accusedId === target.id).length;
    return [
      "Manager",
      ...(abilityName === "prosecute-manager" ? [`Evidence against them: ${pieces}`] : []),
    ];
  }
  if (target.kind === "job-seeker") {
    const { jobSeeker } = target;
    return [
      ...(jobSeeker.kind === "professional"
        ? [`${jobSeeker.profession} · Skill ${jobSeeker.skill}`]
        : []),
      `Asks ${describeTerms(jobSeeker.requestedContract)}`,
    ];
  }

  const { isYours, facts, requestedContract } = target.fighter;
  const knownStats = [
    facts.strength && `Strength ${facts.strength.value}`,
    facts.fitness && `Fitness ${facts.fitness.value}`,
  ].filter((stat) => stat !== undefined);
  return [
    ...(isYours ? ["Your fighter"] : []),
    ...(knownStats.length > 0 ? [knownStats.join(" · ")] : []),
    ...(abilityName === "offer-contract" && requestedContract !== null
      ? [`Asks ${describeTerms(requestedContract)}`]
      : []),
  ];
}
