import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { createRandomId } from "@/client/server-communications/create-random-id";
import { GamePicture } from "@/client/ui/game-picture";
import {
  abilityDefinitions,
  describeOrder,
  shortTimingDescriptions,
  timingDescriptions,
} from "@/shared-game-rules/ability-definitions";
import {
  explainAbilityBlock,
  explainOrderBlock,
  explainPerformerBlock,
  explainTargetBlock,
  listTargets,
  type Block,
} from "@/shared-game-rules/explain-order-block";
import {
  calculatePrice,
  describeDuration,
  listContractExtensions,
} from "@/shared-game-rules/long-jobs";
import {
  findPerformer,
  findTarget,
  listPerformers,
  type Performer,
} from "@/shared-game-rules/find-people";
import type { AbilityName, OrderDraft } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { countWeeks } from "../contract-text";
import { useOffice } from "../office-context";
import { PageTitle } from "../page-title";
import { abilityPictures } from "../pictures/ability-pictures";
import { RemedyButton } from "../remedy-button";
import styles from "./ability-card.module.scss";
import { describeMechanics, nameSource, readRequestedContract } from "./describe-mechanics";
import { EvidenceChoice } from "./evidence-choice";
import { ParticipantPicker } from "./participant-picker";
import { ParticipantSlot } from "./participant-slot";
import {
  resolveParticipant,
  type ParticipantRole,
  type ResolvedParticipant,
} from "./resolve-participant";
import { WeeklyOffer } from "./weekly-offer";

// Every order is filled in here, whether the player started from the target, from whoever does it, or
// from the ability. Nothing is spent until the server accepts it. Choosing a person takes the place of
// the card for a moment, and leaves the rest of the draft alone.
export function AbilityCard({
  abilityName,
  initialPerformerId,
  initialTargetId,
  roleBeingChosen,
  onChooseRole,
}: {
  abilityName: AbilityName;
  initialPerformerId?: string;
  initialTargetId?: string;
  // Which side the player is picking somebody for, or null while the card itself is shown.
  roleBeingChosen: ParticipantRole | null;
  onChooseRole(role: ParticipantRole | null): void;
}) {
  const {
    gameView: latestGameView,
    openPageNames,
    returnToDesk,
    leaveForFighter,
    sendDecision,
  } = useOffice();
  // While the server decides, the card stays as it was sent: an accepted order makes its own source
  // busy, which would otherwise look like a problem.
  const [gameViewWhenSent, setGameViewWhenSent] = useState<PlayerGameView | null>(null);
  const gameView = gameViewWhenSent ?? latestGameView;
  const isSending = gameViewWhenSent !== null;

  const [chosenSourceId, setChosenSourceId] = useState<string>();
  const [chosenTargetId, setChosenTargetId] = useState<string>();
  const [weeklyPayText, setWeeklyPayText] = useState<string>();
  const [chosenEvidenceIds, setChosenEvidenceIds] = useState<string[]>([]);
  const [refusal, setRefusal] = useState("");
  // Known at once, unlike the state, so a second press in the same instant does nothing.
  const isWaitingForAnswer = useRef(false);
  const lastRequest = useRef({ order: "", requestId: "" });
  const contentReference = useRef<HTMLDivElement>(null);
  useFocusAfterChoosing(contentReference, roleBeingChosen);

  const ability = abilityDefinitions[abilityName];
  const source = resolveSource(gameView, abilityName, initialPerformerId, chosenSourceId);
  const target = resolveTarget(gameView, abilityName, initialTargetId, chosenTargetId);
  // Remembered, so that somebody filled in automatically is not swapped for another person later.
  if (initialPerformerId === undefined && chosenSourceId === undefined && source.personId) {
    setChosenSourceId(source.personId);
  }
  if (initialTargetId === undefined && chosenTargetId === undefined && target.personId) {
    setChosenTargetId(target.personId);
  }

  const performer =
    source.personId === undefined ? undefined : findPerformer(gameView, source.personId);
  const targetPerson =
    target.personId === undefined ? undefined : findTarget(gameView, target.personId);

  const requestedContract =
    abilityName === "offer-contract" && targetPerson !== undefined
      ? readRequestedContract(targetPerson)
      : null;
  // Starts at what they ask for, until the player changes it.
  const shownWeeklyPay = weeklyPayText ?? String(requestedContract?.weeklyPay ?? "");
  const weeklyPay =
    requestedContract !== null && shownWeeklyPay !== "" ? Number(shownWeeklyPay) : null;

  const usableEvidence =
    abilityName === "prosecute-manager"
      ? gameView.office.evidence.filter(({ accusedId }) => accusedId === target.personId)
      : [];
  const chosenEvidence = usableEvidence.filter(({ id }) => chosenEvidenceIds.includes(id));

  const order: OrderDraft | null =
    source.personId === undefined || (ability.targetKind !== null && target.personId === undefined)
      ? null
      : {
          abilityName,
          performerId: source.personId,
          targetId: target.personId ?? null,
          weeklyPay,
          evidenceIds: chosenEvidence.map(({ id }) => id),
        };
  const block =
    explainParticipantBlock(source) ??
    explainParticipantBlock(target) ??
    (order === null
      ? (explainAbilityBlock(gameView, abilityName) ?? explainMissingPerson(source))
      : explainOrderBlock(gameView, order));
  const price = calculatePrice(gameView.office.employees, abilityName, performer?.id ?? null);
  const contractExtensions = listContractExtensions(
    gameView.office.employees,
    abilityName,
    performer?.id ?? null,
  );
  const duration = describeDuration(abilityName);
  const orderInWords = describeOrder(abilityName, performer, targetPerson?.name);
  const mechanics = describeMechanics(abilityName, {
    gameView,
    performer,
    target: targetPerson,
    weeklyPay,
    evidence: chosenEvidence,
  });

  function choosePerson(role: ParticipantRole, personId: string): void {
    setRefusal("");
    if (role === "source") {
      setChosenSourceId(personId);
    } else if (personId !== chosenTargetId) {
      setChosenTargetId(personId);
      setWeeklyPayText(undefined);
      setChosenEvidenceIds([]);
    }
    onChooseRole(null);
  }

  // The same order keeps its request id, so sending it again after a lost answer cannot do it twice.
  function readRequestId(orderToSend: OrderDraft): string {
    const orderText = JSON.stringify(orderToSend);
    if (lastRequest.current.order !== orderText) {
      lastRequest.current = { order: orderText, requestId: createRandomId() };
    }
    return lastRequest.current.requestId;
  }

  function describeWhenItHappens(): string {
    if (duration !== null) return `${duration}: see the schedule.`;
    if (ability.timing === "immediately") return "The result is on your phone.";
    return `${timingDescriptions[ability.timing]}.`;
  }

  async function confirm(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (order === null || block !== null || isWaitingForAnswer.current) return;
    isWaitingForAnswer.current = true;
    setGameViewWhenSent(gameView);
    setRefusal("");
    const answer = await sendDecision({ kind: "give-order", order }, readRequestId(order));
    // The player may have left this card in the meantime.
    if (contentReference.current === null) return;
    isWaitingForAnswer.current = false;
    const isFromFighterCard = openPageNames.at(-2) === "fighter";
    // What research taught them is on the fighter's own card, however they got here.
    const fighterId = isFromFighterCard
      ? initialTargetId
      : abilityName === "research-fighter"
        ? targetPerson?.id
        : undefined;
    if (answer.isAccepted && fighterId !== undefined) {
      leaveForFighter(fighterId);
    } else if (answer.isAccepted) {
      returnToDesk(`Accepted: ${orderInWords}. ${describeWhenItHappens()}`);
    } else {
      setGameViewWhenSent(null);
      setRefusal(answer.reason);
    }
  }

  if (roleBeingChosen !== null) {
    const isChoosingSource = roleBeingChosen === "source";
    return (
      <div ref={contentReference}>
        <ParticipantPicker
          gameView={gameView}
          abilityName={abilityName}
          role={roleBeingChosen}
          optionIds={(isChoosingSource ? source : target).optionIds}
          chosenId={(isChoosingSource ? source : target).personId}
          otherName={isChoosingSource ? targetPerson?.name : performer && nameSource(performer)}
          onChoose={(personId) => choosePerson(roleBeingChosen, personId)}
        />
      </div>
    );
  }

  return (
    <div ref={contentReference}>
      <form className={styles.card} onSubmit={(event) => void confirm(event)}>
        <div className={styles.header}>
          <GamePicture image={abilityPictures[abilityName]} className={styles.abilityPicture} />
          <div>
            <PageTitle>{ability.label}</PageTitle>
            <p>{ability.summary}</p>
          </div>
        </div>

        <div className={styles.participants}>
          <ParticipantSlot
            role="source"
            participant={source}
            isDisabled={isSending}
            onChoose={() => onChooseRole("source")}
            person={
              performer && {
                id: performer.id,
                name: nameSource(performer),
                portrait: performer.portrait,
                details:
                  performer.skill === null
                    ? undefined
                    : `${performer.role} · Skill ${performer.skill}`,
              }
            }
          />
          {ability.targetKind !== null && (
            <ParticipantSlot
              role="target"
              participant={target}
              isDisabled={isSending}
              onChoose={() => onChooseRole("target")}
              person={
                targetPerson && {
                  id: targetPerson.id,
                  name: targetPerson.name,
                  portrait: targetPerson.portrait,
                  details:
                    targetPerson.kind === "job-seeker" &&
                    targetPerson.jobSeeker.kind === "professional"
                      ? `${targetPerson.jobSeeker.profession} · Skill ${targetPerson.jobSeeker.skill}`
                      : undefined,
                }
              }
            />
          )}
        </div>

        {requestedContract !== null && (
          <WeeklyOffer
            requestedContract={requestedContract}
            weeklyPayText={shownWeeklyPay}
            isDisabled={isSending}
            onChange={setWeeklyPayText}
          />
        )}
        {usableEvidence.length > 0 && (
          <EvidenceChoice
            evidence={usableEvidence}
            chosenIds={chosenEvidenceIds}
            isDisabled={isSending}
            onChange={setChosenEvidenceIds}
          />
        )}

        <section className={styles.mechanics}>
          <h3>{mechanics.heading}</h3>
          {mechanics.rows.length > 0 && (
            <dl className={styles.rows}>
              {mechanics.rows.map(({ label, value }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
        <section className={styles.explanation}>
          <h3>How it works</h3>
          <ul>
            {mechanics.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>
        <section className={styles.explanation}>
          <h3>Before you confirm</h3>
          <ul>
            {[...mechanics.risks, "It cannot be taken back once confirmed."].map((risk) => (
              <li key={risk}>{risk}</li>
            ))}
          </ul>
        </section>

        <div className={styles.confirmation}>
          <p className={styles.price}>
            {[
              abilityName === "offer-contract" ? "$0 now" : `$${price}`,
              ability.timeCost > 0 && describeTimeCost(ability.timeCost, performer),
              duration ?? shortTimingDescriptions[ability.timing],
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {contractExtensions.map(({ employeeId, name, furtherWeeks, cost }) => (
            <p key={employeeId}>
              ${cost} of this keeps {name} for {countWeeks(furtherWeeks)} longer, until it is over.
            </p>
          ))}
          {refusal !== "" && refusal !== block?.reason && (
            <p role="alert">Not accepted. {refusal}</p>
          )}
          {block !== null && (
            <p>
              {block.reason} <RemedyButton block={block} />
            </p>
          )}
          <button
            type="submit"
            disabled={block !== null || isSending}
            aria-label={isSending ? undefined : `${readConfirmLabel(abilityName)}: ${orderInWords}`}
          >
            {isSending ? "Sending…" : readConfirmLabel(abilityName)}
          </button>
        </div>
      </form>
    </div>
  );
}

function resolveSource(
  gameView: PlayerGameView,
  abilityName: AbilityName,
  fixedId: string | undefined,
  chosenId: string | undefined,
): ResolvedParticipant {
  function explainBlock(performerId: string): Block | null {
    return explainPerformerBlock(gameView, abilityName, performerId);
  }
  const eligibleIds = listPerformers(gameView, abilityName)
    .map(({ id }) => id)
    .filter((id) => explainBlock(id) === null);
  return resolveParticipant({ fixedId, chosenId, eligibleIds, explainBlock });
}

function resolveTarget(
  gameView: PlayerGameView,
  abilityName: AbilityName,
  fixedId: string | undefined,
  chosenId: string | undefined,
): ResolvedParticipant {
  if (abilityDefinitions[abilityName].targetKind === null) return { optionIds: [] };
  return resolveParticipant({
    fixedId,
    chosenId,
    eligibleIds: listTargets(gameView, abilityName).map(({ id }) => id),
    explainBlock: (targetId) => explainTargetBlock(gameView, abilityName, targetId),
  });
}

function explainParticipantBlock({ block, optionIds }: ResolvedParticipant): Block | undefined {
  if (block === undefined || optionIds.length === 0) return block;
  return { reason: `${block.reason} Select somebody else.` };
}

function explainMissingPerson(source: ResolvedParticipant): Block {
  return { reason: source.personId === undefined ? "Select a source." : "Select a target." };
}

function describeTimeCost(timeCost: number, performer: Performer | undefined): string {
  const actions = `${timeCost} ${timeCost === 1 ? "action" : "actions"}`;
  if (performer === undefined) return actions;
  return performer.isManager ? `You spend ${actions}` : `${performer.name} spends ${actions}`;
}

function readConfirmLabel(abilityName: AbilityName): string {
  if (abilityName === "offer-contract") return "Send offer";
  return abilityName === "give-up" ? "Give up" : "Confirm";
}

// Goes to the title of the list when it opens, and back to the side that was being filled when it
// closes.
function useFocusAfterChoosing(
  contentReference: RefObject<HTMLDivElement | null>,
  roleBeingChosen: ParticipantRole | null,
): void {
  const previousRole = useRef(roleBeingChosen);

  useEffect(() => {
    const leftRole = previousRole.current;
    previousRole.current = roleBeingChosen;
    if (leftRole === roleBeingChosen) return;
    const content = contentReference.current;
    const title = content?.querySelector<HTMLElement>("[data-page-title]");
    const slot = content?.querySelector<HTMLElement>(`button[data-role="${leftRole}"]`);
    title?.scrollIntoView({ block: "end" });
    (slot ?? title)?.focus();
  }, [contentReference, roleBeingChosen]);
}
