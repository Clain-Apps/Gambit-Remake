import {
  browserSupportsWebAuthn,
  browserSupportsWebAuthnAutofill,
  startAuthentication,
  WebAuthnAbortService,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { restoreProfile } from "@/client/player-accounts/restore-profile";
import type { AccountRequests } from "@/client/server-communications/use-server-connection";

// For a returning player on a device that does not know them. Any of their passkeys will do, and a
// computer can use the one on their phone. With suggestsInNameBox, the device also offers it as they tap
// the name box.
export function RestoreProfileButton({
  accountRequests,
  className,
  problemClassName,
  suggestsInNameBox = false,
  children,
}: {
  accountRequests: AccountRequests;
  className: string;
  problemClassName: string;
  suggestsInNameBox?: boolean;
  children: ReactNode;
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
      if (suggestsInNameBox && (await browserSupportsWebAuthnAutofill()))
        await signIn(newOptions, true);
    })();
    return () => {
      isGone = true;
      WebAuthnAbortService.cancelCeremony();
    };
  }, [accountRequests, canUsePasskeys, signIn, suggestsInNameBox]);

  if (!canUsePasskeys) return null;

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={options === null}
        onClick={() => void signIn(options!)}
      >
        {children}
      </button>
      <p role="alert" className={problemClassName}>
        {hasFailed && "That passkey did not match a profile."}
      </p>
    </>
  );
}
