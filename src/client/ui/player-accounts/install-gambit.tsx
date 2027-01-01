import { useSyncExternalStore } from "react";
import {
  askBrowserToInstall,
  readWayToInstall,
  subscribeToWayToInstall,
} from "@/client/install-on-phone/install-prompt";
import styles from "./profile-offers.module.scss";

// How to have Gambit as an app, in the way this browser allows. Nothing where it cannot be one, or
// already is.
export function InstallGambit({ onAsk }: { onAsk(): void }) {
  const wayToInstall = useSyncExternalStore(
    subscribeToWayToInstall,
    readWayToInstall,
    () => "none" as const,
  );
  if (wayToInstall === "none") return null;

  return (
    <section className={styles.install} aria-labelledby="install-title">
      <h2 id="install-title">
        {wayToInstall === "already-installed" ? "Gambit is installed" : "Keep Gambit a tap away"}
      </h2>
      {wayToInstall === "already-installed" && <p>Look for the neon fist among your apps.</p>}
      {wayToInstall === "browser-offer" && (
        <button
          type="button"
          className={styles.mainButton}
          onClick={() => {
            onAsk();
            void askBrowserToInstall();
          }}
        >
          Install the app
        </button>
      )}
      {wayToInstall === "share-menu" && (
        <p>
          Tap your browser’s share button, then <strong>Add to Home Screen</strong>.
        </p>
      )}
      {wayToInstall === "browser-menu" && (
        <p>
          Open your browser’s menu, then tap <strong>Add to Home screen</strong> or{" "}
          <strong>Install</strong>.
        </p>
      )}
      {wayToInstall === "open-in-browser" && (
        <p>
          You are inside another app. Open this page in <strong>Safari</strong> or{" "}
          <strong>Chrome</strong> from its menu, and you can install it there.
        </p>
      )}
    </section>
  );
}
