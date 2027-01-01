import { useState } from "react";
import styles from "./invite-friends.module.scss";
import { QrCode } from "./qr-code";

const dialogId = "invite-friends";

// Brings a friend into this player's game: a code to point a camera at for whoever is in the room, and
// the phone's own share menu for everybody else, which also offers the phones nearby.
export function InviteFriends({
  isConnected,
  readInviteCode,
  onOpen,
  onSent,
}: {
  isConnected: boolean;
  // Null when there can be no invites.
  readInviteCode(): Promise<string | null>;
  onOpen(): void;
  onSent(way: "shared" | "copied"): void;
}) {
  const [link, setLink] = useState<string | null>(null);
  const [progress, setProgress] = useState<"loading" | "ready" | "copied" | "failed">("loading");

  async function open(): Promise<void> {
    onOpen();
    setProgress("loading");
    const inviteCode = await readInviteCode();
    setLink(inviteCode === null ? null : `${window.location.origin}/join/${inviteCode}`);
    setProgress(inviteCode === null ? "failed" : "ready");
  }

  async function send(url: string): Promise<void> {
    if (canShare()) {
      try {
        await navigator.share({ url });
        onSent("shared");
      } catch {
        // They closed the menu without choosing anybody.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setProgress("copied");
      onSent("copied");
    } catch {
      // The link is written out below, to be copied by hand.
    }
  }

  return (
    <div className={styles.inviteFriends}>
      <button
        type="button"
        className={styles.openButton}
        popoverTarget={dialogId}
        disabled={!isConnected}
      >
        Invite
      </button>

      <div
        id={dialogId}
        popover="auto"
        className={styles.dialog}
        aria-labelledby="invite-title"
        onToggle={(event) => {
          if (event.newState === "open") void open();
        }}
      >
        <h2 id="invite-title">Bring somebody in</h2>
        {progress === "failed" && <p role="alert">Invites aren’t working right now.</p>}
        {progress === "loading" && <p role="status">Making your link…</p>}
        {link !== null && progress !== "loading" && (
          <>
            <QrCode text={link} label="Your invite, as a code to scan" className={styles.code} />
            <p>Next to you? Have them point their camera at this.</p>
            <button type="button" className={styles.sendButton} onClick={() => void send(link)}>
              {canShare() ? "Send the link" : "Copy the link"}
            </button>
            {canShare() && (
              <p className={styles.note}>
                WhatsApp, Messenger, text, or a phone nearby with AirDrop or Quick Share.
              </p>
            )}
            <p role="status" className={styles.link}>
              {progress === "copied" ? "Copied. Paste it to a friend." : link}
            </p>
          </>
        )}
        <button
          type="button"
          className={styles.closeButton}
          popoverTarget={dialogId}
          popoverTargetAction="hide"
        >
          Done
        </button>
      </div>
    </div>
  );
}

// A computer's share menu leads nowhere most people send messages from, so there the link is copied.
function canShare(): boolean {
  return "share" in navigator && window.matchMedia("(pointer: coarse)").matches;
}
