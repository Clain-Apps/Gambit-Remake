import type { PublicKeyCredentialCreationOptionsJSON } from "@simplewebauthn/browser";
import styles from "./profile-button.module.scss";

// Where a new passkey can live. Each narrows what the device's prompt offers first.
const places = [
  { label: "This device", attachment: "platform", hint: "client-device" },
  { label: "A phone, by scanning a code", attachment: "cross-platform", hint: "hybrid" },
  { label: "A security key", attachment: "cross-platform", hint: "security-key" },
] as const;

// Every passkey of a profile gets its owner in, so they can add as many as they have places for.
export function AddPasskey({
  options,
  onAdd,
}: {
  // Null while a new set is being asked for.
  options: PublicKeyCredentialCreationOptionsJSON | null;
  onAdd(options: PublicKeyCredentialCreationOptionsJSON): void;
}) {
  return (
    <>
      <p>Add a passkey on:</p>
      {places.map(({ label, attachment, hint }) => (
        <button
          key={hint}
          type="button"
          className={styles.otherButton}
          disabled={options === null}
          onClick={() =>
            onAdd({
              ...options!,
              hints: [hint],
              authenticatorSelection: {
                ...options!.authenticatorSelection,
                authenticatorAttachment: attachment,
              },
            })
          }
        >
          {label}
        </button>
      ))}
    </>
  );
}
