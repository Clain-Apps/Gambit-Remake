import {
  startAuthentication,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { useEffect, useState } from "react";
import type { AccountRequests } from "@/client/server-communications/use-server-connection";
import styles from "./profile-button.module.scss";

// For somebody who saved a profile twice, such as once on a phone and once on a computer. They show that
// they hold the passkey of both, one after the other, and the two become one.
export function JoinOwnProfiles({ accountRequests }: { accountRequests: AccountRequests }) {
  const [options, setOptions] = useState<PublicKeyCredentialRequestOptionsJSON | null>(null);
  const [isThisOneProved, setIsThisOneProved] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  // Asked for ahead of the press, so that the press itself can go straight to the device's own prompt.
  useEffect(() => {
    void accountRequests.startPasskeySignIn().then(setOptions);
  }, [accountRequests]);

  async function showPasskey(optionsJSON: PublicKeyCredentialRequestOptionsJSON): Promise<void> {
    setHasFailed(false);
    try {
      const outcome = await accountRequests.proveProfile(
        await startAuthentication({ optionsJSON }),
      );
      if (outcome === "joined") return window.location.reload();
      if (outcome === "proved") setIsThisOneProved(true);
      setHasFailed(outcome === "failed");
    } catch {
      // They closed the prompt.
    }
    // The server takes one answer to each challenge.
    setOptions(await accountRequests.startPasskeySignIn());
  }

  return (
    <details className={styles.privacy}>
      <summary>Saved yourself twice?</summary>
      <p>
        {isThisOneProved
          ? "Now use the passkey of your other profile. It needs the same name as this one."
          : "Join your two profiles into this one. First use this one’s passkey, then the other’s."}
      </p>
      <button
        type="button"
        className={styles.otherButton}
        disabled={options === null}
        onClick={() => void showPasskey(options!)}
      >
        {isThisOneProved ? "Use the other passkey" : "Use this profile’s passkey"}
      </button>
      <p role="alert">{hasFailed && "That passkey did not match. Nothing was changed."}</p>
    </details>
  );
}
