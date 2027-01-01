import {
  browserSupportsWebAuthn,
  browserSupportsWebAuthnAutofill,
  startAuthentication,
  WebAuthnAbortService,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { useCallback, useEffect, useState } from "react";
import { restoreProfile } from "@/client/player-accounts/restore-profile";
import type { AccountRequests } from "@/client/server-communications/use-server-connection";

// For a returning player on a phone that does not know them. Their phone also offers their passkey as
// they tap the name box, and this button asks for it outright.
export function RestoreProfileButton({
  accountRequests,
  className,
  problemClassName,
}: {
  accountRequests: AccountRequests;
  className: string;
  problemClassName: string;
}) {
  const [options, setOptions] = useState<PublicKeyCredentialRequestOptionsJSON | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [canUsePasskeys] = useState(browserSupportsWebAuthn);

  const signIn = useCallback(
    async (optionsJSON: PublicKeyCredentialRequestOptionsJSON, useBrowserAutofill = false) => {
      try {
        const response = await startAuthentication({ optionsJSON, useBrowserAutofill });
        const profile = await accountRequests.finishPasskeySignIn(response);
        if (profile !== null) return restoreProfile(profile);
        setHasFailed(true);
        // The server takes one answer to each challenge.
        setOptions(await accountRequests.startPasskeySignIn());
      } catch {
        // They closed the prompt, or another one took its place.
      }
    },
    [accountRequests],
  );

  useEffect(() => {
    if (!canUsePasskeys) return;
    let isGone = false;
    void (async () => {
      const newOptions = await accountRequests.startPasskeySignIn();
      if (isGone || newOptions === null) return;
      setOptions(newOptions);
      if (await browserSupportsWebAuthnAutofill()) await signIn(newOptions, true);
    })();
    return () => {
      isGone = true;
      WebAuthnAbortService.cancelCeremony();
    };
  }, [accountRequests, canUsePasskeys, signIn]);

  if (!canUsePasskeys || options === null) return null;

  return (
    <>
      <button type="button" className={className} onClick={() => void signIn(options)}>
        I saved my profile
      </button>
      <p role="alert" className={problemClassName}>
        {hasFailed && "That passkey did not match a profile."}
      </p>
    </>
  );
}
