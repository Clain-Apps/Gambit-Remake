import {
  startAuthentication,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { useEffect, useState } from "react";
import type { AccountRequests } from "@/client/server-communications/use-server-connection";
import styles from "./profile-button.module.scss";

// For an admin, who shows a passkey they already have before adding another.
export function ProveToAddPasskey({
  accountRequests,
  onProved,
}: {
  accountRequests: AccountRequests;
  onProved(): void;
}) {
  const [options, setOptions] = useState<PublicKeyCredentialRequestOptionsJSON | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  // Asked for ahead of the press, so that the press itself can go straight to the device's own prompt.
  useEffect(() => {
    void accountRequests.startPasskeySignIn().then(setOptions);
  }, [accountRequests]);

  async function prove(optionsJSON: PublicKeyCredentialRequestOptionsJSON): Promise<void> {
    setHasFailed(false);
    try {
      const response = await startAuthentication({ optionsJSON });
      if ((await accountRequests.proveProfile(response)) === "proved") return onProved();
      setHasFailed(true);
    } catch {
      // They closed the prompt.
    }
    // The server takes one answer to each challenge.
    setOptions(await accountRequests.startPasskeySignIn());
  }

  return (
    <>
      <p>To add a passkey to an admin profile, first use one you already have.</p>
      <button
        type="button"
        className={styles.otherButton}
        disabled={options === null}
        onClick={() => void prove(options!)}
      >
        Use your passkey
      </button>
      <p role="alert">{hasFailed && "That passkey did not match."}</p>
    </>
  );
}
