import { useState } from "react";
import { GameGuide } from "@/client/ui/game-guide/game-guide";
import styles from "./how-to-play-button.module.scss";

const guideId = "how-the-game-works";

// The game's documentation, from the top. It starts at the top every time it is opened.
export function HowToPlayButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button type="button" className={styles.openButton} popoverTarget={guideId}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {/* A documentation page: a title, a list of contents, and the text beside it. */}
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 8h18M9 8v13M5 12h2M5 15h2M12 12h6M12 15h6M12 18h4" />
        </svg>
        <span>How to play docs</span>
      </button>

      {/* The browser closes it on Escape, or a press anywhere else. */}
      <div
        id={guideId}
        popover="auto"
        className={styles.guidePanel}
        aria-label="How to play docs"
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
    </>
  );
}
