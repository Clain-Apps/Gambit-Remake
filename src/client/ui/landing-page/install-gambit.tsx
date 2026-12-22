import { useState } from "react";
import type { WayToPlay } from "@/client/install-on-phone/choose-way-to-play";
import { askBrowserToInstall } from "@/client/install-on-phone/install-prompt";
import { NeonSignButton } from "@/client/ui/pre-game-look/neon-sign-button";
import { installSignPicture } from "./landing-page-pictures";
import styles from "./landing-page.module.scss";

// Takes the place of the name form in a browser, so that Gambit is played as an app.
export function InstallGambit({ wayToPlay }: { wayToPlay: Exclude<WayToPlay, "enter"> }) {
  const [isExplaining, setIsExplaining] = useState(false);

  if (wayToPlay === "open-the-installed-app") {
    return (
      <p role="status" className={styles.message}>
        Gambit is installed. Open the app to play.
      </p>
    );
  }

  return (
    <>
      <NeonSignButton
        sign={installSignPicture}
        words="Install app"
        onClick={() => {
          if (wayToPlay === "install-from-browser-offer") void askBrowserToInstall();
          else setIsExplaining(true);
        }}
      />
      <p role="status" className={styles.message}>
        {isExplaining && wayToPlay === "install-from-share-menu" && (
          <>
            Tap your browser’s share button, then <strong>Add to Home Screen</strong>. Then open
            Gambit from there.
          </>
        )}
        {isExplaining && wayToPlay === "install-from-browser-menu" && (
          <>
            Open your browser’s menu, then tap <strong>Add to Home screen</strong> or{" "}
            <strong>Install</strong>. Then open Gambit from there.
          </>
        )}
      </p>
    </>
  );
}
