import { startAuthentication } from "@simplewebauthn/browser";
import Link from "next/link";
import { useState } from "react";
import { setAllowsRecording } from "@/client/player-journey/visit";
import { forgetClient } from "@/client/server-communications/remembered-client";
import type { AccountRequests } from "@/client/server-communications/use-server-connection";
import type { ProfileStatus } from "@/shared-types/player-accounts/account-messages";
import styles from "./profile-button.module.scss";

// What a player can do about what is kept: say no to being recorded, or have it all deleted.
export function PrivacyChoices({
  allowsRecording,
  children,
  canDelete,
  profileStatus,
  accountRequests,
  onAllowRecording,
}: {
  // Somebody who has not said who they are could be deleting another person on the device.
  allowsRecording: boolean;
  children: React.ReactNode;
  canDelete: boolean;
  profileStatus: ProfileStatus;
  accountRequests: AccountRequests;
  onAllowRecording(isAllowed: boolean): void;
}) {
  const [deletion, setDeletion] = useState<"no" | "asking" | "deleting" | "failed">("no");

  async function deleteEverything(): Promise<void> {
    setDeletion("deleting");
    if (await prove()) {
      forgetClient();
      // Everything this page still remembers of them goes too.
      window.location.reload();
    } else setDeletion("failed");
  }

  // A saved profile needs its passkey, so that nobody else holding the device can delete it.
  async function prove(): Promise<boolean> {
    if (profileStatus !== "saved") return await accountRequests.deleteProfile(null);
    const optionsJSON = await accountRequests.startPasskeySignIn();
    if (optionsJSON === null) return false;
    try {
      return await accountRequests.deleteProfile(await startAuthentication({ optionsJSON }));
    } catch {
      return false;
    }
  }

  return (
    <details className={styles.privacy}>
      <summary>Saved data &amp; privacy</summary>
      {children}
      <p className={styles.note}>
        Playing again can add new data. Your name and sign-in history go with your profile.
      </p>
      <p>
        <Link href="/our-promise">What Gambit keeps</Link>
      </p>
      <label>
        <input
          type="checkbox"
          checked={allowsRecording}
          onChange={({ target }) => {
            setAllowsRecording(target.checked);

            onAllowRecording(target.checked);
          }}
        />
        Share play activity (optional)
      </label>
      {!canDelete ? null : deletion === "no" || deletion === "failed" ? (
        <button type="button" className={styles.otherButton} onClick={() => setDeletion("asking")}>
          Delete everything about me
        </button>
      ) : (
        <>
          <p>This deletes your profile, passkeys and history for good. It can’t be undone.</p>
          <button
            type="button"
            className={styles.deleteButton}
            disabled={deletion === "deleting"}
            onClick={() => void deleteEverything()}
          >
            Delete it all
          </button>
          <button type="button" className={styles.otherButton} onClick={() => setDeletion("no")}>
            Keep it
          </button>
        </>
      )}
      <p role="alert">{deletion === "failed" && "That did not work. Nothing was deleted."}</p>
    </details>
  );
}
