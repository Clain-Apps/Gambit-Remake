import {
  browserSupportsWebAuthn,
  startRegistration,
  startAuthentication,
} from "@simplewebauthn/browser";
import { rememberManager } from "@/client/server-communications/remembered-client";
import { readAllowsRecording } from "@/client/player-journey/visit";
import { useState, useEffect, type ReactNode } from "react";
import type {
  AccountRequests,
  SendToServer,
} from "@/client/server-communications/use-server-connection";
import type {
  AccountDetails,
  LinkNews,
  ProfileStatus,
} from "@/shared-types/player-accounts/account-messages";
import { AdminPrivileges } from "./admin-privileges";
import { InstallGambit } from "./install-gambit";
import { JoinOwnProfiles } from "./join-own-profiles";
import { PrivacyChoices } from "./privacy-choices";
import { RestoreProfileButton } from "./restore-profile-button";
import styles from "./profile-button.module.scss";

const dialogId = "profile-offers";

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
  settings,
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
  settings: ReactNode;
}) {
  const [details, setDetails] = useState<AccountDetails | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [allowsRecording, setRecording] = useState(readAllowsRecording);
  const request = linkNews?.request ?? null;
  const suggestedName = linkNews?.suggestedName ?? null;
  const sentCode = linkNews?.sentCode ?? null;
  const hasSomethingToAnswer = !!(request || suggestedName);
  const available = profileStatus !== "unavailable";
  const canSave = available && profileStatus === "unsaved" && !!playerName;
  useEffect(() => {
    if (profileStatus !== "saved" || !playerName) return;
    // Left by signing in just before this page loaded. A linked device needs none.
    const token = sessionStorage.getItem("gambit-profile-unlock");
    sessionStorage.removeItem("gambit-profile-unlock");
    void accountRequests.readAccount(token).then((data) => {
      if (data) setDetails(data);
    });
  }, [accountRequests, profileStatus, playerName]);
  const keys = details?.keys ?? [];
  const here = keys.some((key) => key.here);
  const locked = profileStatus === "saved" && !keys.length;
  const complete = here && keys.length >= 2 && allowsRecording;
  const state = locked ? "locked" : !keys.length ? "guest" : complete ? "ready" : "setup";
  const accessLevel = {
    guest: "Anonymous",
    locked: playerName ? "Recognized" : "Profile found",
    setup: here && keys.length >= 2 ? "Verified" : "Finish setup",
    ready: "Secured",
  }[state];
  const title = {
    guest: "Playing as a guest",
    locked: "Welcome back",
    setup: "Profile unlocked",
    ready: "You are all set",
  }[state];
  const message = !available
    ? "Profile storage is unavailable."
    : locked
      ? "Use your passkey to manage your profile and saved data."
      : !playerName
        ? "Choose a player name to save your progress."
        : !keys.length
          ? "Save your player name and manager with a passkey."
          : !here
            ? "Add a passkey here for quick sign-in."
            : keys.length < 2
              ? "Add a backup in case you lose this device."
              : !allowsRecording
                ? "Your passkeys are set. Optional play activity is off."
                : "This device and a backup are ready.";
  const icon = (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {state === "guest" ? (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </>
      ) : state === "locked" ? (
        <>
          <rect x="5" y="10" width="14" height="11" rx="3" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
        </>
      ) : (
        <>
          <path d="M12 2 21 6v5q0 7-9 11-9-4-9-11V6Z" />
          <path d={complete ? "m8 12 3 3 5-6" : "M12 7v6m0 3v.2"} />
        </>
      )}
    </svg>
  );
  async function change(action: string, id = "") {
    setBusy(true);
    setProblem("");
    try {
      let proof = null;
      // Being on a trusted device is enough to look, and not to change.
      if (action !== "unlock" && keys.length && !details?.hasShownPasskey) {
        const shown = await accountRequests.readAccount(await askForPasskey());
        if (!shown) throw Error();
        setDetails(shown);
      }
      if (action === "unlock") {
        proof = await askForPasskey();
      } else if (action === "client-device" || action === "hybrid" || action === "security-key") {
        const options = await accountRequests.startPasskeySetup();
        if (!options) throw Error();
        const response = await startRegistration({
          optionsJSON: {
            ...options,
            hints: [action],
            authenticatorSelection: {
              ...options.authenticatorSelection,
              authenticatorAttachment: action === "client-device" ? "platform" : "cross-platform",
            },
          },
        });
        if (!(await accountRequests.finishPasskeySetup(response))) throw Error();
        void navigator.storage?.persist?.();
      } else if (!(await accountRequests.removeAccountItem(action, id))) throw Error();
      if (action === "manager") rememberManager(null);
      const updated = await accountRequests.readAccount(proof);
      setDetails(updated);
      if (!updated && action === "key") {
        setProblem("Passkey deleted. Unlock with a remaining passkey.");
        return;
      }
      if (!updated) throw Error();
    } catch (error) {
      setProblem(
        error instanceof Error && error.name === "InvalidStateError"
          ? "That passkey is already registered."
          : error instanceof Error && error.name === "NotAllowedError"
            ? "Passkey prompt closed."
            : "Could not complete that change. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function askForPasskey() {
    const optionsJSON = await accountRequests.startPasskeySignIn();
    if (!optionsJSON) throw Error();
    return await startAuthentication({ optionsJSON });
  }
  function remove(kind: string, label: string, id = "") {
    if (window.confirm("Delete " + label + " from Gambit? This cannot be undone."))
      void change(kind, id);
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
    return null;
  }
  return (
    <>
      <button
        type="button"
        className={styles.profileButton}
        data-state={state}
        data-catches-the-eye={(canSave && hasTimeToSpare) || undefined}
        popoverTarget={dialogId}
      >
        {icon}
        <span className={styles.identity}>
          <span className={styles.name}>User profile &amp; settings</span>
          <span className={styles.accessLevel}>
            {playerName ?? "Guest"} &middot; {isAdmin && keys.length > 0 ? "Admin - " : ""}
            {accessLevel}
          </span>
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
        aria-label="User profile and settings"
        onToggle={(event) => {
          setIsOpen(event.newState === "open");
          if (event.newState === "open" && playerName && available)
            void accountRequests.readAccount(null).then((data) => {
              if (data) setDetails(data);
            });
        }}
        data-state={state}
      >
        <header className={styles.heading}>
          <span>{icon}</span>
          <div>
            <small>{playerName ?? "Guest"}</small>
            <h2>{title}</h2>
          </div>
          <button
            type="button"
            aria-label="Close profile"
            popoverTarget={dialogId}
            popoverTargetAction="hide"
          >
            &times;
          </button>
        </header>
        <p>{message}</p>
        {isAdmin && keys.length > 0 && (
          <details className={styles.privacy}>
            <summary>Admin privileges</summary>
            <AdminPrivileges />
          </details>
        )}
        {available && !browserSupportsWebAuthn() ? (
          <p>Use a browser with passkey support to manage sign-in.</p>
        ) : locked && playerName ? (
          <button
            type="button"
            disabled={busy}
            className={styles.mainButton}
            onClick={() => void change("unlock")}
          >
            Unlock with passkey
          </button>
        ) : null}
        {available && !locked && playerName && (
          <>
            {keys.length > 0 && (
              <section className={styles.keys}>
                <h3>Passkeys &middot; {keys.length}</h3>
                {keys.map((key) => (
                  <div className={styles.row} key={key.id}>
                    <div>
                      {key.name}
                      {key.here && <em>This device</em>}
                      {key.inUse && <em>In use now</em>}
                      <small>
                        Added{" "}
                        {new Date(key.added).toLocaleDateString(undefined, { dateStyle: "medium" })}
                      </small>
                    </div>
                    <button
                      type="button"
                      disabled={busy || keys.length === 1}
                      title={keys.length === 1 ? "Add another passkey first" : "Remove passkey"}
                      aria-label={"Delete " + key.name}
                      onClick={() => remove("key", key.name, key.id)}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </section>
            )}
            {browserSupportsWebAuthn() && (
              <fieldset disabled={busy} className={styles.actions}>
                {!here && (
                  <button
                    type="button"
                    className={styles.mainButton}
                    onClick={() => void change("client-device")}
                  >
                    {keys.length ? "+ This device" : "Save on this device"}
                  </button>
                )}
                <button
                  type="button"
                  className={styles.otherButton}
                  onClick={() => void change("hybrid")}
                >
                  + Phone
                </button>
                <button
                  type="button"
                  className={styles.otherButton}
                  onClick={() => void change("security-key")}
                >
                  + Security key
                </button>
              </fieldset>
            )}
          </>
        )}
        {details && (
          <dl className={styles.identifiers}>
            <dt>Profile ID</dt>
            <dd>{details.profileId}</dd>
            <dt>This device’s ID</dt>
            <dd>{details.deviceId}</dd>
          </dl>
        )}
        {settings}
        {isOpen && available && canSwitchPlayer && (!playerName || canSave) && (
          <RestoreProfileButton
            accountRequests={accountRequests}
            className={locked ? styles.mainButton : styles.otherButton}
            problemClassName={styles.note}
          >
            {locked ? "Unlock with passkey" : "Use an existing profile"}
          </RestoreProfileButton>
        )}
        <p role="status">{busy ? "Please wait..." : problem}</p>
        {!locked && renderOffer()}
        {available && !locked && (
          <PrivacyChoices
            canDelete={!!playerName}
            profileStatus={profileStatus}
            accountRequests={accountRequests}
            allowsRecording={allowsRecording}
            onAllowRecording={(allowed) => {
              setRecording(allowed);
              sendToServer("allowRecording", allowed);
            }}
          >
            {details?.data.map((item) => (
              <div key={item.kind} className={styles.row}>
                <div>
                  {item.label}
                  <small>{item.value}</small>
                </div>
                {item.kind !== "profile" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove(item.kind, item.label)}
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
          </PrivacyChoices>
        )}
        <details className={styles.privacy}>
          <summary>More options</summary>
          {isOpen && !!keys.length && canSwitchPlayer && (
            <JoinOwnProfiles accountRequests={accountRequests} />
          )}
          <InstallGambit onAsk={() => sendToServer("recordStep", "install-asked", null)} />
        </details>
      </div>
    </>
  );
}
