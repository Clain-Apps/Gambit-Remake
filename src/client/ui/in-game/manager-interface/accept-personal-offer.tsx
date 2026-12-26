import { useRef, useState } from "react";
import { createRandomId } from "@/client/server-communications/create-random-id";
import type { PersonalOffer } from "@/shared-types/game/employee";
import { countWeeks } from "./contract-text";
import { useOffice } from "./office-context";
import styles from "./person-card.module.scss";

// Somebody who came to you themselves. There is nothing to negotiate: take it this week, or let it go.
export function AcceptPersonalOffer({ offer }: { offer: PersonalOffer }) {
  const { sendDecision } = useOffice();
  const [isSending, setIsSending] = useState(false);
  const [refusal, setRefusal] = useState("");
  // The same decision every time it is pressed, so sending it again cannot do it twice.
  const requestId = useRef<string>(undefined);
  const { id, name, requestedContract, isStaying } = offer;
  const { weeklyPay, numberOfWeeks } = requestedContract;

  async function accept(): Promise<void> {
    setIsSending(true);
    setRefusal("");
    requestId.current ??= createRandomId();
    const answer = await sendDecision(
      { kind: "accept-personal-offer", professionalId: id },
      requestId.current,
    );
    setIsSending(false);
    if (!answer.isAccepted) setRefusal(answer.reason);
  }

  return (
    <section className={styles.advice}>
      <h3>{isStaying ? "Wants to stay" : "Came to see you"}</h3>
      <p>
        {name} {isStaying ? "would like to stay with you" : "would like to work for you again"} for{" "}
        <strong>
          ${weeklyPay} a week, for {countWeeks(numberOfWeeks)}
        </strong>
        . It takes none of your time. Only you can take this offer, and only this week.
      </p>
      <button
        type="button"
        data-emphasis="primary"
        disabled={isSending}
        onClick={() => void accept()}
      >
        {isSending ? "Sending…" : "Accept"}
      </button>
      {refusal !== "" && <p role="alert">{refusal}</p>}
    </section>
  );
}
