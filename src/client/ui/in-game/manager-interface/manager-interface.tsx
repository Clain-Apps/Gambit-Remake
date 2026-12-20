import { useCallback, useState } from "react";
import type {
  CommandAnswer,
  ManagerCommand,
  ManagerDecision,
} from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import styles from "./manager-interface.module.scss";
import { OfficeContext } from "./office-context";
import { OfficeDialog } from "./office-dialog";
import { OfficeLinks } from "./office-links";
import { OfficeStatus } from "./office-status";
import { ThisWeeksFight } from "./this-weeks-fight";
import { useOfficePages } from "./use-office-pages";
import { LatestActivity } from "./activity-list";

// The manager options stage. This week's fight is always the home view, and everything else opens
// over it in one dialog. The whole interface goes away when the stage ends, taking any unfinished
// choice with it.
export function ManagerInterface({
  gameView,
  onSetReady,
  onSendCommand,
}: {
  gameView: PlayerGameView;
  onSetReady(isReady: boolean): void;
  onSendCommand(command: ManagerCommand): Promise<CommandAnswer>;
}) {
  const officePages = useOfficePages();
  const [notice, setNotice] = useState("");
  const { weekNumber, office } = gameView;

  const sendDecision = useCallback(
    (decision: ManagerDecision, requestId: string) =>
      onSendCommand({ requestId, weekNumber, decision }),
    [onSendCommand, weekNumber],
  );

  function goBack(newNotice = ""): void {
    setNotice(newNotice);
    officePages.goBack();
  }

  return (
    <OfficeContext
      value={{
        gameView,
        sendDecision,
        goBack,
        openPage(page) {
          setNotice("");
          officePages.openPage(page);
        },
      }}
    >
      <div className={styles.office}>
        <OfficeStatus onSetReady={onSetReady} />
        <p role="status" className={styles.notice}>
          {officePages.openPages.length === 0 && notice}
        </p>
        {office.hasGivenUp && <p>You have given up. You can look around, but not act.</p>}
        {office.isInJail && (
          <p>
            You are in jail this week
            {office.furtherWeeksInJail > 0 && ` and for ${office.furtherWeeksInJail} more`}. Your
            employees can still work for you.
          </p>
        )}
        <ThisWeeksFight />
        <OfficeLinks />
        <LatestActivity />
      </div>
      <OfficeDialog officePages={officePages} notice={notice} onBack={() => goBack()} />
    </OfficeContext>
  );
}
