import type { ProfileSummary } from "@/shared-types/player-accounts/account-messages";
import styles from "./profile-button.module.scss";

// What is kept about this player: their passkeys and the devices they have played on.
export function ProfileStatusSummary({ summary }: { summary: ProfileSummary }) {
  const { passkeys, devices, gamesFinished, firstSeenAt } = summary;
  return (
    <section className={styles.status} aria-label="Your profile status">
      <p className={styles.note}>
        Playing since {formatDay(firstSeenAt)} · {gamesFinished}{" "}
        {gamesFinished === 1 ? "game" : "games"} finished
      </p>
      <details className={styles.privacy}>
        <summary>Your passkeys ({passkeys.length})</summary>
        {passkeys.length === 0 && <p>None yet.</p>}
        <ul>
          {passkeys.map((passkey) => (
            <li key={passkey.shortId}>
              <strong>{passkey.madeBy}</strong>
              <span>
                Added {formatDay(passkey.createdAt)}
                {passkey.createdOn && ` on ${passkey.createdOn}`}
              </span>
              {passkey.lastUsedAt && <span>Last used {formatDay(passkey.lastUsedAt)}</span>}
              {passkey.isSynced && <span>Copied to your other devices by its keeper</span>}
            </li>
          ))}
        </ul>
      </details>
      <details className={styles.privacy}>
        <summary>Your devices ({devices.length})</summary>
        <ul>
          {devices.map((device) => (
            <li key={device.shortId}>
              <strong>
                {device.description}
                {device.isThisOne && " (this one)"}
              </strong>
              <span>
                Last played {formatDay(device.lastUsedAt)} · ID {device.shortId}
              </span>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

function formatDay(isoTime: string): string {
  return new Date(isoTime).toLocaleDateString(undefined, { dateStyle: "medium" });
}
