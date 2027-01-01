import { browserSupportsWebAuthn, startRegistration } from "@simplewebauthn/browser";
import type { PublicKeyCredentialCreationOptionsJSON } from "@simplewebauthn/browser";
import { useState } from "react";
import type { AccountRequests } from "@/client/server-communications/use-server-connection";
import type { ProfileStatus } from "@/shared-types/player-accounts/account-messages";
import styles from "./save-profile.module.scss";

const dialogId = "save-profile";

// An icon at the side of a screen, for whenever a player has a moment. It offers to keep their profile
// with a passkey, and goes once that is done.
export function SaveProfile({
  place,
  profileStatus,
  accountRequests,
}: {
  // Each screen has its own free corner.
  place: "lobby" | "game";
  profileStatus: ProfileStatus;
  accountRequests: AccountRequests;
}) {
  // Asked for as the dialog opens, so that the press itself can go straight to the phone's own prompt.
  const [options, setOptions] = useState<PublicKeyCredentialCreationOptionsJSON | null>(null);
  const [progress, setProgress] = useState<"ready" | "saving" | "saved" | "failed">("ready");

  // Stays up after saving, to say that it worked.
  const isOffered = profileStatus === "unsaved" || progress === "saved";
  if (!isOffered || !browserSupportsWebAuthn()) return null;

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

  return (
    <div className={styles.saveProfile} data-place={place}>
      <button
        type="button"
        className={styles.icon}
        aria-label={progress === "saved" ? "Profile saved" : "Save my profile"}
        popoverTarget={dialogId}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c1-4 4-6 8-6s7 2 8 6" />
          {progress !== "saved" && <path d="M19 3v6m-3-3h6" />}
        </svg>
      </button>

      <div
        id={dialogId}
        popover="auto"
        className={styles.dialog}
        aria-label="Save my profile"
        onToggle={(event) => {
          if (event.newState === "open" && progress !== "saved") void prepare();
        }}
      >
        {progress === "saved" ? (
          <h2 role="status">Profile saved</h2>
        ) : (
          <>
            <h2>Save your profile</h2>
            <p>Keep your name and manager, even on a new phone. No password.</p>
            <button
              type="button"
              className={styles.saveButton}
              disabled={options === null || progress === "saving"}
              onClick={() => void saveProfile(options!)}
            >
              Use face or fingerprint
            </button>
            <p role="status">{progress === "failed" && "That did not work. Try again."}</p>
            <p className={styles.note}>
              Gambit keeps your name, manager, phone type and IP address. Your face and fingerprint
              never leave your phone.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
