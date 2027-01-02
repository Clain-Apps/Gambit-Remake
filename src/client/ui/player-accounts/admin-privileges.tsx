import Link from "next/link";
import styles from "./profile-button.module.scss";

// What an admin can do that other players cannot.
export function AdminPrivileges() {
  return (
    <div className={styles.privileges}>
      <ul>
        <li>See who is connected, and every player’s profile</li>
        <li>See which records might be one person</li>
      </ul>
      <Link href="/player-connections-lab">Open player connections</Link>
    </div>
  );
}
