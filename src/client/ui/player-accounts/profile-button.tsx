import { browserSupportsWebAuthn, startRegistration } from "@simplewebauthn/browser";
import type { PublicKeyCredentialCreationOptionsJSON } from "@simplewebauthn/browser";
import { useState } from "react";
import type {
  AccountRequests,
  SendToServer,
} from "@/client/server-communications/use-server-connection";
import type { LinkNews, ProfileStatus } from "@/shared-types/player-accounts/account-messages";
import { InstallGambit } from "./install-gambit";
import { PrivacyChoices } from "./privacy-choices";
import styles from "./profile-button.module.scss";

const dialogId = "profile-offers";

// Who is playing, and how far Gambit knows them. It never opens by itself. Behind it is whichever comes
// first: another device asking to be theirs, an account that might already be theirs, or keeping this one
// with a passkey, and below it the app and their privacy. A dot says there is something to answer, and a
// glint now and then that there is something to keep.
export function ProfileButton({
  playerName,
  hasTimeToSpare,
  profileStatus,
  linkNews,
  accountRequests,
  sendToServer,
}: {
  // Undefined until they have given one.
  playerName: string | undefined;
  // Only then may it try to catch their eye.
  hasTimeToSpare: boolean;
  profileStatus: ProfileStatus;
  linkNews: LinkNews | null;
  accountRequests: AccountRequests;
  sendToServer: SendToServer;
}) {
  // Asked for as the dialog opens, so that the press itself can go straight to the phone's own prompt.
  const [options, setOptions] = useState<PublicKeyCredentialCreationOptionsJSON | null>(null);
  const [progress, setProgress] = useState<"ready" | "saving" | "saved" | "failed">("ready");

  const request = linkNews?.request ?? null;
  const suggestedName = linkNews?.suggestedName ?? null;
  const sentCode = linkNews?.sentCode ?? null;
  const isNamed = playerName !== undefined;
  const accessLevel = isNamed && profileStatus === "saved" ? "Standard" : "Anonymous";
  const canSave = isNamed && profileStatus === "unsaved" && browserSupportsWebAuthn();
  const hasSomethingToAnswer = request !== null || suggestedName !== null;

  async function prepare(): Promise<void> {
    setOptions(await accountRequests.startPasskeySetup());
  }

  async function saveProfile(optionsJSON: PublicKeyCredentialCreationOptionsJSON): Promise<void> {
    setProgress("saving");
    try {
      const response = await startRegistration({ optionsJSON });
      if (await accountRequests.finishPasskeySetup(response)) {
        // Asks the browser not to clear away the key that says this is them.
        void navigator.storage?.persist?.();
        setProgress("saved");
        return;
      }
      setProgress("failed");
    } catch (error: unknown) {
      // Closing the phone's prompt is not a failure.
      const wasCancelled = error instanceof Error && error.name === "NotAllowedError";
      setProgress(wasCancelled ? "ready" : "failed");
    }
    await prepare();
  }

  function renderOffer() {
    if (request !== null) {
      return (
        <>
          <h2>Is this you?</h2>
          <p>
            Somebody on {request.deviceKind} says they are you. Only say yes if it shows the code{" "}
            <strong>{request.code}</strong>.
          </p>
          <button
            type="button"
            className={styles.mainButton}
            onClick={() => accountRequests.answerLinkRequest(request.id, true)}
          >
            Yes, that’s me
          </button>
          <button
            type="button"
            className={styles.otherButton}
            onClick={() => accountRequests.answerLinkRequest(request.id, false)}
          >
            No
          </button>
        </>
      );
    }
    if (progress === "saved") return <h2 role="status">Profile saved</h2>;
    if (sentCode !== null) {
      return (
        <>
          <h2>Check your other device</h2>
          <p>Open Gambit there, press your name at the top, and say yes to the code</p>
          <p className={styles.code}>{sentCode}</p>
        </>
      );
    }
    if (suggestedName !== null) {
      return (
        <>
          <h2>Played as {suggestedName} before?</h2>
          <p>Join this device to that profile. You confirm it on your other one.</p>
          <button
            type="button"
            className={styles.mainButton}
            onClick={() => void accountRequests.askToLink()}
          >
            Yes, that’s me
          </button>
        </>
      );
    }
    if (!canSave) return null;
    return (
      <>
        <h2>Save your profile</h2>
        <p>Keep your name and manager, even on a new phone. No password.</p>
        <button
          type="button"
          className={styles.mainButton}
          disabled={options === null || progress === "saving"}
          onClick={() => void saveProfile(options!)}
        >
          Use face or fingerprint
        </button>
        <p role="status">{progress === "failed" && "That did not work. Try again."}</p>
        <p className={styles.note}>
          Do this on your own phone, not a borrowed one. Your face and fingerprint never leave it.
        </p>
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        className={styles.profileButton}
        data-catches-the-eye={(canSave && hasTimeToSpare) || undefined}
        popoverTarget={dialogId}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c1-4 4-6 8-6s7 2 8 6" />
        </svg>
        <span className={styles.identity}>
          <span className={styles.name}>{playerName ?? "New here"}</span>
          <span className={styles.accessLevel}>{accessLevel}</span>
        </span>
        {hasSomethingToAnswer && (
          <span className={styles.dot}>
            <span className="visually-hidden">Something to answer</span>
          </span>
        )}
      </button>

      <div
        id={dialogId}
        popover="auto"
        className={styles.dialog}
        aria-label="Your profile"
        onToggle={(event) => {
          if (event.newState === "open" && canSave) void prepare();
        }}
      >
        <p className={styles.accessLevelMeaning}>
          {accessLevel === "Standard"
            ? "Standard: your profile is saved, and a passkey proves it is you."
            : "Anonymous: only this device knows you."}
        </p>
        {renderOffer()}
        <InstallGambit onAsk={() => sendToServer("recordStep", "install-asked", null)} />
        {profileStatus !== "unavailable" && (
          <PrivacyChoices
            canDelete={isNamed}
            profileStatus={profileStatus}
            accountRequests={accountRequests}
            onAllowRecording={(isAllowed) => sendToServer("allowRecording", isAllowed)}
          />
        )}
      </div>
    </>
  );
}
