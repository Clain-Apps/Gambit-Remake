import { browserSupportsWebAuthn, startRegistration } from "@simplewebauthn/browser";
import type { PublicKeyCredentialCreationOptionsJSON } from "@simplewebauthn/browser";
import { useState } from "react";
import type {
  AccountRequests,
  SendToServer,
} from "@/client/server-communications/use-server-connection";
import type {
  LinkNews,
  ProfileStatus,
  ProfileSummary,
} from "@/shared-types/player-accounts/account-messages";
import { AddPasskey } from "./add-passkey";
import { AdminPrivileges } from "./admin-privileges";
import { InstallGambit } from "./install-gambit";
import { JoinOwnProfiles } from "./join-own-profiles";
import { PrivacyChoices } from "./privacy-choices";
import { ProveToAddPasskey } from "./prove-to-add-passkey";
import { ProfileStatusSummary } from "./profile-status-summary";
import { RestoreProfileButton } from "./restore-profile-button";
import styles from "./profile-button.module.scss";

const dialogId = "profile-offers";

const accessLevelMeanings = {
  Anonymous: "Anonymous: only this device knows you.",
  Standard: "Standard: your profile is saved, and a passkey proves it is you.",
  Admin: "Admin: you run Gambit, and a passkey proves it is you.",
};

// Who is playing, and how far Gambit knows them. It never opens by itself. Behind it is whichever comes
// first: another device asking to be theirs, an account that might already be theirs, or keeping this one
// with a passkey, and below it the app and their privacy. A dot says there is something to answer, and a
// glint now and then that there is something to keep.
export function ProfileButton({
  playerName,
  hasTimeToSpare,
  canSwitchPlayer,
  profileStatus,
  isAdmin,
  linkNews,
  accountRequests,
  sendToServer,
}: {
  // Undefined until they have given one.
  playerName: string | undefined;
  // Only then may it try to catch their eye.
  hasTimeToSpare: boolean;
  // Not in the middle of a game, or with a seat in one, which would be lost.
  canSwitchPlayer: boolean;
  profileStatus: ProfileStatus;
  isAdmin: boolean;
  linkNews: LinkNews | null;
  accountRequests: AccountRequests;
  sendToServer: SendToServer;
}) {
  // Asked for as the dialog opens, so that the press itself can go straight to the phone's own prompt.
  const [options, setOptions] = useState<PublicKeyCredentialCreationOptionsJSON | null>(null);
  const [progress, setProgress] = useState<"ready" | "saving" | "saved" | "already" | "failed">(
    "ready",
  );
  const [isOpen, setIsOpen] = useState(false);
  const [summary, setSummary] = useState<ProfileSummary | null>(null);

  const request = linkNews?.request ?? null;
  const suggestedName = linkNews?.suggestedName ?? null;
  const sentCode = linkNews?.sentCode ?? null;
  const isNamed = playerName !== undefined;
  const isSaved = isNamed && profileStatus === "saved";
  const accessLevel = !isSaved ? "Anonymous" : isAdmin ? "Admin" : "Standard";
  const canUsePasskeys = isNamed && profileStatus !== "unavailable" && browserSupportsWebAuthn();
  const canSave = canUsePasskeys && profileStatus === "unsaved";
  const hasSomethingToAnswer = request !== null || suggestedName !== null;

  async function prepare(): Promise<void> {
    setOptions(await accountRequests.startPasskeySetup());
  }

  async function readSummary(): Promise<void> {
    setSummary(await accountRequests.readProfileSummary());
  }

  async function refresh(): Promise<void> {
    await readSummary();
    await prepare();
  }

  async function saveProfile(optionsJSON: PublicKeyCredentialCreationOptionsJSON): Promise<void> {
    setProgress("saving");
    try {
      const response = await startRegistration({ optionsJSON });
      if (await accountRequests.finishPasskeySetup(response)) {
        // Asks the browser not to clear away the key that says this is them.
        void navigator.storage?.persist?.();
        setProgress("saved");
        await readSummary();
        // Ready for another one.
        await prepare();
        return;
      }
      setProgress("failed");
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.name : "";
      if (reason === "InvalidStateError") setProgress("already");
      // Closing the device's prompt is not a failure.
      else setProgress(reason === "NotAllowedError" ? "ready" : "failed");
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
    if (!canUsePasskeys) return null;
    // A profile that has just been saved stays on "saved" until the server has said so.
    if (!canSave || progress === "saved") {
      return (
        <>
          <h2 role="status">Profile saved</h2>
          {summary?.needsProofToAddPasskey ? (
            <ProveToAddPasskey accountRequests={accountRequests} onProved={() => void refresh()} />
          ) : (
            <AddPasskey
              options={progress === "saving" ? null : options}
              onAdd={(chosenOptions) => void saveProfile(chosenOptions)}
            />
          )}
          <p role="status">
            {progress === "saved" && "Passkey added."}
            {progress === "already" && "That one already has a passkey for you."}
            {progress === "failed" && "That did not work. Try again."}
          </p>
        </>
      );
    }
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
        {isOpen && canSwitchPlayer && (
          <RestoreProfileButton
            accountRequests={accountRequests}
            className={styles.otherButton}
            problemClassName={styles.note}
          >
            I already have a profile
          </RestoreProfileButton>
        )}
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
          setIsOpen(event.newState === "open");
          if (event.newState !== "open") return;
          if (canUsePasskeys) void prepare();
          setProgress("ready");
          if (isNamed && profileStatus !== "unavailable") void readSummary();
        }}
      >
        <p className={styles.accessLevelMeaning}>{accessLevelMeanings[accessLevel]}</p>
        {accessLevel === "Admin" && <AdminPrivileges />}
        {renderOffer()}
        {isNamed && summary !== null && <ProfileStatusSummary summary={summary} />}
        {isOpen && canUsePasskeys && !canSave && canSwitchPlayer && (
          <JoinOwnProfiles accountRequests={accountRequests} />
        )}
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
