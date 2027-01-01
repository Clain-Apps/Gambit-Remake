import { GamePicture } from "@/client/ui/game-picture";
import { gameContents } from "@/shared-game-rules/game-modes";
import { useOffice } from "../office-context";
import { deskPictures } from "../pictures/office-pictures";
import { Album } from "./album";
import styles from "./desk.module.scss";
import { Newspaper } from "./newspaper";
import { Phone } from "./phone";
import { StaffClipboard } from "./staff-clipboard";

// Everything lying on the desk. Each thing has its own place, so nothing moves when the evidence
// turns up.
export function Desk() {
  const { gameView, openPage } = useOffice();
  const { evidence, lawsuits, loan } = gameView.office;

  return (
    <nav aria-label="Desk" className={styles.desk}>
      <Newspaper />
      <StaffClipboard />
      <Phone />
      <Album name="known-fighters" />
      <Album name="other-managers" />
      {(evidence.length > 0 || lawsuits.length > 0) && (
        <button
          type="button"
          className={`${styles.deskObject} ${styles.evidenceFolder}`}
          onClick={() => openPage({ name: "evidence" })}
        >
          <GamePicture image={deskPictures.evidenceFolder} className={styles.objectArt} />
          <span className="visually-hidden">Evidence ({evidence.length})</span>
          <span className={styles.evidenceCount} aria-hidden="true">
            {evidence.length > 0
              ? `${evidence.length} ${evidence.length === 1 ? "item" : "items"}`
              : "Lawsuit"}
          </span>
        </button>
      )}
      {gameContents[gameView.gameMode].hasLoanShark && (
        <button
          type="button"
          className={`${styles.deskObject} ${styles.loanSharkCard}`}
          onClick={() => openPage({ name: "loan-shark" })}
        >
          <GamePicture image={deskPictures.loanSharkCard} className={styles.objectArt} />
          <span className="visually-hidden">Loan Shark</span>
          {loan !== null && loan.debt > 0 && (
            <span className={styles.debt}>
              <span className="visually-hidden">, you </span>owe ${loan.debt}
            </span>
          )}
        </button>
      )}
    </nav>
  );
}
