import { useState, useSyncExternalStore } from "react";
import {
  askBrowserToInstall,
  readInstallOption,
  subscribeToInstallOption,
} from "@/client/install-on-phone/install-prompt";
import styles from "./landing-page.module.scss";

// Shown only where Gambit can be installed, and is not already.
export function InstallButton() {
  const installOption = useSyncExternalStore(
    subscribeToInstallOption,
    readInstallOption,
    () => "not-available" as const,
  );
  const [isExplaining, setIsExplaining] = useState(false);

  if (installOption === "not-available") return null;
  if (isExplaining) {
    return (
      <p role="status" className={styles.installHelp}>
        Open the share menu, then choose <strong>Add to Home Screen</strong>.
      </p>
    );
  }

  return (
    <button
      type="button"
      className={styles.installButton}
      onClick={() => {
        if (installOption === "ask-the-browser") void askBrowserToInstall();
        else setIsExplaining(true);
      }}
    >
      Install the app
    </button>
  );
}
