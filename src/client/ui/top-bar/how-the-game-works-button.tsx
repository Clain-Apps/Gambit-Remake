import { useState } from "react";
import { GameGuide } from "@/client/ui/game-guide/game-guide";
import styles from "./how-the-game-works-button.module.scss";

const guideId = "how-the-game-works";

// The whole game, explained from the top. It starts at the top every time it is opened.
export function HowTheGameWorksButton({ className }: { className: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={className}
        aria-label="How the Game Works"
        title="How the Game Works"
        popoverTarget={guideId}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M9.3 9.5a2.8 2.8 0 1 1 4 2.5c-.9.4-1.3 1-1.3 2M12 17v.1" />
        </svg>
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
    </>
  );
}
