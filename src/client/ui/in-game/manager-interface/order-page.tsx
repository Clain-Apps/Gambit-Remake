import { useRef, useState, type FormEvent } from "react";
import { createRandomId } from "@/client/server-communications/create-random-id";
import { GamePicture } from "@/client/ui/game-picture";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import {
  abilityDefinitions,
  describeOrder,
  timingDescriptions,
} from "@/shared-game-rules/ability-definitions";
import {
  explainAbilityBlock,
  explainOrderBlock,
  explainPerformerBlock,
  explainTargetBlock,
  listTargets,
} from "@/shared-game-rules/explain-order-block";
import { findTarget, listPerformers, type Performer } from "@/shared-game-rules/find-people";
import type { AbilityName, OrderDraft } from "@/shared-types/game/order";
import { countWeeks } from "./contract-text";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { abilityPictures } from "./pictures/ability-pictures";
import { RemedyButton } from "./remedy-button";

// Every order is filled in here, whether the player started from the target, from whoever does it, or
// from the ability. Nothing is spent until the server accepts it.
export function OrderPage({
  abilityName,
  initialPerformerId,
  initialTargetId,
}: {
  abilityName: AbilityName;
  initialPerformerId?: string;
  initialTargetId?: string;
}) {
  const { gameView, goBack, sendDecision } = useOffice();
  const { office } = gameView;
  const ability = abilityDefinitions[abilityName];

  const [chosenPerformerId, setChosenPerformerId] = useState(initialPerformerId);
  const [chosenTargetId, setChosenTargetId] = useState(initialTargetId);
  const [weeklyPayText, setWeeklyPayText] = useState<string>();
  const [evidenceIds, setEvidenceIds] = useState<string[]>([]);
  const [requestId] = useState(createRandomId);
  const [isSending, setIsSending] = useState(false);
  // Known at once, unlike the state, so a second press in the same instant does nothing.
  const isWaitingForAnswer = useRef(false);
  const [refusal, setRefusal] = useState("");
  const formReference = useRef<HTMLFormElement>(null);

  const performers = listPerformers(gameView, abilityName);
  const freePerformers = performers.filter(
    ({ id }) => explainPerformerBlock(gameView, abilityName, id) === null,
  );
  // With a real choice, the player makes it. With only one option, it is filled in for them.
  const onlyPerformer = freePerformers.length === 1 ? freePerformers[0] : undefined;
  const performerId = chosenPerformerId ?? onlyPerformer?.id;
  const performer = performers.find(({ id }) => id === performerId);

  const target = chosenTargetId === undefined ? undefined : findTarget(gameView, chosenTargetId);
  const targetBlock =
    chosenTargetId === undefined ? null : explainTargetBlock(gameView, abilityName, chosenTargetId);

  const requestedContract =
    target?.kind === "fighter"
      ? target.fighter.requestedContract
      : target?.kind === "job-seeker"
        ? target.jobSeeker.requestedContract
        : null;
  const isOffer = abilityName === "offer-contract";
  // Starts at what they ask for, until the player types something.
  const shownWeeklyPay = weeklyPayText ?? String(requestedContract?.weeklyPay ?? "");
  const weeklyPay = isOffer && shownWeeklyPay !== "" ? Number(shownWeeklyPay) : null;

  const order: OrderDraft | null =
    performerId === undefined
      ? null
      : { abilityName, performerId, targetId: chosenTargetId ?? null, weeklyPay, evidenceIds };
  const block =
    order === null
      ? (explainAbilityBlock(gameView, abilityName) ?? { reason: "Choose who does this." })
      : explainOrderBlock(gameView, order);
  const confirmText = describeOrder(abilityName, performer, target?.name);

  async function confirm(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (order === null || block !== null || isWaitingForAnswer.current) return;
    isWaitingForAnswer.current = true;
    setIsSending(true);
    setRefusal("");
    const answer = await sendDecision({ kind: "give-order", order }, requestId);
    // The player may have left this page in the meantime.
    if (formReference.current === null) return;
    isWaitingForAnswer.current = false;
    setIsSending(false);
    if (answer.isAccepted) {
      goBack(
        `Accepted: ${confirmText}. ${ability.timing === "immediately" ? "The result is on your phone." : `${timingDescriptions[ability.timing]}.`}`,
      );
    } else {
      setRefusal(answer.reason);
    }
  }

  return (
    <form
      ref={formReference}
      className={styles.orderForm}
      onSubmit={(event) => void confirm(event)}
    >
      <div className={styles.orderHeader}>
        <GamePicture image={abilityPictures[abilityName]} className={styles.orderPicture} />
        <div>
          <PageTitle>{ability.label}</PageTitle>
          <p>{ability.effect}</p>
        </div>
      </div>
      <p>
        <strong>Risk:</strong> {ability.risk}
      </p>
      {ability.changesFightPerformance && (
        <p>
          <strong>Not built yet:</strong> this week&rsquo;s fight is a placeholder that picks a
          living fighter at random. Condition, strength and fitness do not change the odds.
        </p>
      )}

      {performers.length > 0 && ability.professions.length > 0 && (
        <fieldset>
          <legend>
            {ability.canManagerPerform ? "Who does it" : ability.professions.join(" or ")}
          </legend>
          {onlyPerformer !== undefined && performerId === onlyPerformer.id && (
            <p>Only {onlyPerformer.isManager ? "you" : onlyPerformer.name} can do this now.</p>
          )}
          {performers.map((option) => {
            const performerBlock = explainPerformerBlock(gameView, abilityName, option.id);
            return (
              <label key={option.id} className={styles.choice}>
                <input
                  type="radio"
                  name="performer"
                  checked={performerId === option.id}
                  disabled={performerBlock !== null}
                  onChange={() => setChosenPerformerId(option.id)}
                />
                <Portrait portrait={option.portrait} name={option.name} />
                <span>{performerBlock?.reason ?? describePerformer(option)}</span>
              </label>
            );
          })}
        </fieldset>
      )}

      {ability.targetKind !== null && (
        <fieldset>
          <legend>{ability.targetRole}</legend>
          {targetBlock !== null && <p>{targetBlock.reason}</p>}
          {listTargets(gameView, abilityName).map(({ id, name, portrait }) => (
            <label key={id} className={styles.choice}>
              <input
                type="radio"
                name="target"
                checked={chosenTargetId === id}
                onChange={() => {
                  setChosenTargetId(id);
                  setWeeklyPayText(undefined);
                  setEvidenceIds([]);
                }}
              />
              <Portrait portrait={portrait} name={name} />
              <span>{name}</span>
            </label>
          ))}
        </fieldset>
      )}

      {isOffer && requestedContract !== null && (
        <>
          <label>
            Weekly offer in dollars (asks for ${requestedContract.weeklyPay})
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={shownWeeklyPay}
              onChange={(event) => setWeeklyPayText(event.target.value)}
            />
          </label>
          <p>
            For {countWeeks(requestedContract.numberOfWeeks)}. Nothing is paid now. If they accept,
            their first ${weeklyPay ?? 0} is taken at the end of this week, out of whatever you have
            left. {describeOfferRisk(weeklyPay, requestedContract.weeklyPay)}
          </p>
        </>
      )}

      {abilityName === "prosecute-manager" && target !== undefined && (
        <fieldset>
          <legend>Evidence to use</legend>
          {office.evidence
            .filter(({ accusedId }) => accusedId === target.id)
            .map(({ id, weekNumber, description }) => (
              <label key={id} className={styles.choice}>
                <input
                  type="checkbox"
                  checked={evidenceIds.includes(id)}
                  onChange={(event) =>
                    setEvidenceIds((ids) =>
                      event.target.checked ? [...ids, id] : ids.filter((other) => other !== id),
                    )
                  }
                />
                <span>
                  Week {weekNumber}: {description}
                </span>
              </label>
            ))}
        </fieldset>
      )}

      <p>
        <strong>Costs:</strong> ${ability.moneyCost}
        {performer !== undefined &&
          ability.timeCost > 0 &&
          ` and ${ability.timeCost} of ${performer.isManager ? "your own" : `${performer.name}'s`} time`}
        .
        {performer !== undefined && block === null && (
          <>
            {" "}
            You will have ${office.money - ability.moneyCost} left, and{" "}
            {performer.isManager ? "you" : performer.name} will have{" "}
            {performer.timeRemaining - ability.timeCost} of {performer.timeCapacity} time free.
          </>
        )}
      </p>
      <p>
        <strong>Happens:</strong> {timingDescriptions[ability.timing].toLowerCase()}. It cannot be
        taken back once confirmed.
      </p>

      {block !== null && (
        <p>
          {block.reason} <RemedyButton block={block} />
        </p>
      )}
      {refusal !== "" && <p role="alert">Not accepted. {refusal}</p>}
      <div className={styles.buttonRow}>
        <button type="submit" disabled={block !== null || isSending}>
          {isSending ? "Sending…" : confirmText}
        </button>
        <button type="button" onClick={() => goBack()}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function describePerformer({
  isManager,
  name,
  role,
  skill,
  timeRemaining,
  timeCapacity,
}: Performer) {
  return isManager
    ? `You: ${timeRemaining} of ${timeCapacity} time free`
    : `${name}: ${role}, skill ${skill}, free this week`;
}

function describeOfferRisk(weeklyPay: number | null, requestedPay: number): string {
  if (weeklyPay === null) return "";
  if (weeklyPay >= requestedPay) {
    return "They will not refuse this as too low, but a rival who offers more would win.";
  }
  if (weeklyPay < requestedPay / 2) return "This is too low, and they are sure to refuse.";
  return "This is below what they ask, so they may refuse, and a rival who offers more would win.";
}
