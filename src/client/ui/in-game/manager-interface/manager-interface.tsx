import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { GamePicture } from "@/client/ui/game-picture";
import type {
  CommandAnswer,
  ManagerCommand,
  ManagerDecision,
} from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { HowToWinPlaque } from "./how-to-win-plaque";
import { OfficeContext } from "./office-context";
import { OfficeDialog } from "./office-dialog";
import { OfficeLinks } from "./office-links";
import styles from "./office-scene.module.scss";
import { OfficeStatus } from "./office-status";
import { officeBackgroundPicture } from "./pictures/office-pictures";
import { ThisWeeksFight } from "./this-weeks-fight";
import { useOfficePages } from "./use-office-pages";

// The manager options stage. This week's fight, on the monitor, is always the home view, and
// everything else opens over it in one dialog. The whole interface goes away when the stage ends,
// taking any unfinished choice with it.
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
  const statusReference = useRef<HTMLDivElement>(null);
  const statusHeight = useMeasuredHeight(statusReference);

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
      {/* The dialog opens below the status strip, which stays in view. */}
      <div
        className={styles.office}
        style={{ "--office-status-height": `${statusHeight}px` } as CSSProperties}
      >
        <div ref={statusReference} className={styles.statusDock}>
          <OfficeStatus onSetReady={onSetReady} />
          <div className={styles.notices}>
            <p role="status" className={styles.notice}>
              {officePages.openPages.length === 0 && notice}
            </p>
            {office.hasGivenUp && (
              <p className={styles.notice}>You have given up. You can look around, but not act.</p>
            )}
            {office.isInJail && (
              <p className={styles.notice}>
                You are in jail this week
                {office.furtherWeeksInJail > 0 && ` and for ${office.furtherWeeksInJail} more`}.
                Your employees can still work for you.
              </p>
            )}
          </div>
        </div>

        <GamePicture image={officeBackgroundPicture} className={styles.ambientLight} />
        {/* The office art is one picture, and everything on it is placed by its width, so the plaque,
            the monitor and the desk stay on their spots at every screen size. The scene always fits
            the space below the status strip: a short screen loses the top of the wall first. */}
        <div className={styles.sceneSpace}>
          <div className={styles.officeScene} data-first-week={weekNumber === 1}>
            <div className={styles.officeWall}>
              <div className={styles.wallScene}>
                <GamePicture image={officeBackgroundPicture} className={styles.officeArt} />
                <HowToWinPlaque />
                <div className={styles.monitorScreen}>
                  <ThisWeeksFight />
                </div>
              </div>
            </div>
            <div className={styles.deskSurface}>
              <GamePicture image={officeBackgroundPicture} className={styles.deskSurfaceArt} />
              <OfficeLinks />
            </div>
          </div>
        </div>

        <OfficeDialog officePages={officePages} notice={notice} onBack={() => goBack()} />
      </div>
    </OfficeContext>
  );
}

// Follows an element's height as it wraps or grows.
function useMeasuredHeight(reference: RefObject<HTMLElement | null>): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const element = reference.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [reference]);

  return height;
}
