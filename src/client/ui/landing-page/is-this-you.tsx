import type { AccountRequests } from "@/client/server-communications/use-server-connection";
import { RestoreProfileButton } from "@/client/ui/player-accounts/restore-profile-button";
import styles from "./landing-page.module.scss";

// Somebody has saved a profile under the name just given. Only its passkey says that it is them, and
// without it they are somebody else who happens to have the same name.
export function IsThisYou({
  playerName,
  accountRequests,
  isEntering,
  onSomeoneElse,
}: {
  playerName: string;
  accountRequests: AccountRequests;
  isEntering: boolean;
  onSomeoneElse(): void;
}) {
  const className = `${styles.displayButton} ${styles.wideButton}`;
  return (
    <section aria-labelledby="is-this-you">
      <h2 id="is-this-you" className={styles.nameLabel}>
        {playerName}, is that you?
      </h2>
      <p>
        Somebody saved a profile with that name. Show it’s yours with this device or your phone.
      </p>
      <RestoreProfileButton
        accountRequests={accountRequests}
        className={`${styles.mainButton} ${styles.wideButton} ${styles.restoreButton}`}
        problemClassName={styles.problem}
      >
        Yes, that’s me
      </RestoreProfileButton>
      <button
        type="button"
        className={`${className} ${styles.restoreButton}`}
        aria-disabled={isEntering}
        onClick={onSomeoneElse}
      >
        No, I’m someone else
      </button>
    </section>
  );
}
