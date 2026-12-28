import { useState } from "react";
import { GameGuide } from "@/client/ui/game-guide/game-guide";
import styles from "./how-the-game-works-button.module.scss";

const guideId = "how-the-game-works";

// The whole game, explained from the top. It starts at the top every time it is opened.
export function HowTheGameWorksButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={styles.howTheGameWorks}>
      <button type="button" className={styles.openButton} popoverTarget={guideId}>
        How the Game Works
      </button>

      {/* The browser closes it on Escape, or a press anywhere else. */}
      <div
        id={guideId}
        popover="auto"
        className={styles.guidePanel}
        aria-label="How the Game Works"
        onToggle={(event) => setIsOpen(event.newState === "open")}
      >
        <div className={styles.pages}>
          {isOpen && <GameGuide rootTopicId="how-the-game-works" />}
        </div>
        <button
          type="button"
          className={styles.closeButton}
          popoverTarget={guideId}
          popoverTargetAction="hide"
        >
          Close
        </button>
      </div>
    </div>
  );
}
