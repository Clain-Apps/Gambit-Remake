import { useRef, useState } from "react";
import { createRandomId } from "@/client/server-communications/create-random-id";
import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { findOwnLawsuit } from "@/shared-game-rules/explain-order-block";
import type { Evidence, PendingLawsuit, RivalRecord } from "@/shared-types/game/manager-office";
import { AbilityList } from "./ability-list";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

// The evidence nobody has used yet, and the lawsuits that are waiting for their trial.
export function EvidencePage() {
  const { gameView } = useOffice();
  const { evidence, lawsuits, rivals } = gameView.office;
  const rivalsInvolved = rivals.filter(
    ({ id }) =>
      evidence.some(({ accusedId }) => accusedId === id) ||
      lawsuits.some(({ prosecutorId, accusedId }) => [prosecutorId, accusedId].includes(id)),
  );

  return (
    <>
      <PageTitle>Evidence</PageTitle>
      <p>
        Proof your agents collected, good enough for court. The accused does not know you have it.
      </p>
      {rivalsInvolved.length === 0 && <p>You have no evidence left.</p>}
      {rivalsInvolved.map((rival) => (
        <CasesWithRival key={rival.id} rival={rival} />
      ))}
    </>
  );
}

function CasesWithRival({ rival }: { rival: RivalRecord }) {
  const { gameView } = useOffice();
  const { evidence, lawsuits } = gameView.office;
  const ownLawsuit = findOwnLawsuit(gameView, rival.id);
  const lawsuitAgainstYou = lawsuits.find(({ prosecutorId }) => prosecutorId === rival.id);
  const unusedEvidence = evidence.filter(({ accusedId }) => accusedId === rival.id);

  return (
    <section>
      <h3>
        <PersonButton kind="manager" id={rival.id} name={rival.name} portrait={rival.portrait} />
      </h3>
      {lawsuitAgainstYou !== undefined && (
        <p>
          <strong>{rival.name} is suing you.</strong> The trial is at the end of week{" "}
          {lawsuitAgainstYou.trialWeek}. Lawyers you employ that week lower the chance that each
          crime is proven.
        </p>
      )}
      {ownLawsuit !== undefined && (
        <>
          <p>
            <strong>Your lawsuit goes to trial at the end of week {ownLawsuit.trialWeek}.</strong>{" "}
            In it so far:
          </p>
          <EvidenceItems evidence={ownLawsuit.evidence} />
        </>
      )}
      {unusedEvidence.length > 0 && (
        <>
          {ownLawsuit !== undefined && <p>Not used yet:</p>}
          <EvidenceItems evidence={unusedEvidence} lawsuit={ownLawsuit} />
          {ownLawsuit === undefined && (
            <AbilityList names={["prosecute-manager"]} targetId={rival.id} />
          )}
        </>
      )}
    </section>
  );
}

// Pass the lawsuit that these can still be added to.
function EvidenceItems({ evidence, lawsuit }: { evidence: Evidence[]; lawsuit?: PendingLawsuit }) {
  return (
    <ul className={styles.plainList}>
      {evidence.map(({ id, crime, weekNumber, description }) => (
        <li key={id}>
          Week {weekNumber}, {abilityDefinitions[crime].label}. {description}
          {lawsuit !== undefined && <AddToLawsuit evidenceId={id} lawsuitId={lawsuit.id} />}
        </li>
      ))}
    </ul>
  );
}

function AddToLawsuit({ evidenceId, lawsuitId }: { evidenceId: string; lawsuitId: string }) {
  const { sendDecision } = useOffice();
  const [isSending, setIsSending] = useState(false);
  const [refusal, setRefusal] = useState("");
  // The same decision every time it is pressed, so sending it again cannot do it twice.
  const requestId = useRef<string>(undefined);

  async function add(): Promise<void> {
    setIsSending(true);
    setRefusal("");
    requestId.current ??= createRandomId();
    const answer = await sendDecision(
      { kind: "add-evidence", lawsuitId, evidenceIds: [evidenceId] },
      requestId.current,
    );
    setIsSending(false);
    if (!answer.isAccepted) setRefusal(answer.reason);
  }

  return (
    <>
      <button
        type="button"
        className={styles.addToLawsuit}
        disabled={isSending}
        onClick={() => void add()}
      >
        {isSending ? "Adding…" : "Add to the lawsuit"}
      </button>
      {refusal !== "" && <span role="alert">{refusal}</span>}
    </>
  );
}
