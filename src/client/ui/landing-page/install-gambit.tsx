import type { WayToPlay } from "@/client/install-on-phone/choose-way-to-play";
import { askBrowserToInstall } from "@/client/install-on-phone/install-prompt";
import styles from "./landing-page.module.scss";

// Takes the place of the name form in a browser, so that Gambit is played as an app.
export function InstallGambit({ wayToPlay }: { wayToPlay: Exclude<WayToPlay, "enter"> }) {
  if (wayToPlay === "install-from-browser-offer") {
    return (
      <button
        type="button"
        className={`${styles.mainButton} ${styles.wideButton}`}
        onClick={() => void askBrowserToInstall()}
      >
        Install Gambit
      </button>
    );
  }

  return (
    <section aria-labelledby="install-title">
      <h2 id="install-title" className={styles.installTitle}>
        {wayToPlay === "open-the-installed-app" ? "Gambit is installed" : "Install Gambit"}
      </h2>
      <p role="status" className={styles.installSteps}>
        {wayToPlay === "open-the-installed-app" && "Open the app to play."}
        {wayToPlay === "install-from-share-menu" && (
          <>
            Tap your browser’s share button, then <strong>Add to Home Screen</strong>. Then open
            Gambit from there.
          </>
        )}
        {wayToPlay === "install-from-browser-menu" && (
          <>
            Open your browser’s menu, then tap <strong>Add to Home screen</strong> or{" "}
            <strong>Install</strong>. Then open Gambit from there.
          </>
        )}
      </p>
    </section>
  );
}
