import { useRef, useState, type FormEvent } from "react";
import { textLengthLimits } from "@/shared-types/matchmaking-lobby/text-length-limits";
import styles from "./landing-page.module.scss";

export function NameForm({
  isEntering,
  onStartTyping,
  onEnter,
}: {
  isEntering: boolean;
  onStartTyping(): void;
  onEnter(playerName: string): void;
}) {
  const nameBoxReference = useRef<HTMLInputElement>(null);
  const [isNameMissing, setIsNameMissing] = useState(false);

  function submitName(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const name = nameBoxReference.current!.value.trim();
    setIsNameMissing(name === "");
    if (name === "") nameBoxReference.current!.focus();
    else onEnter(name);
  }

  return (
    <form noValidate onSubmit={submitName}>
      <label htmlFor="player-name" className={styles.nameLabel}>
        Name
      </label>
      <div className={styles.nameRow}>
        <input
          ref={nameBoxReference}
          id="player-name"
          name="firstName"
          type="text"
          maxLength={textLengthLimits.playerName}
          // A value Chrome does not recognise, such as "nickname", leaves it guessing, and it guessed
          // that this was the name on a payment card.
          // The last word lets the phone offer a saved passkey here.
          autoComplete="given-name webauthn"
          enterKeyHint="go"
          required
          readOnly={isEntering}
          aria-invalid={isNameMissing}
          aria-describedby="name-problem"
          onChange={() => {
            setIsNameMissing(false);
            onStartTyping();
          }}
        />
        <button type="submit" className={styles.mainButton} aria-disabled={isEntering}>
          Enter
        </button>
      </div>
      <p id="name-problem" role="alert" className={styles.problem}>
        {isNameMissing && "Enter your name first."}
      </p>
    </form>
  );
}
