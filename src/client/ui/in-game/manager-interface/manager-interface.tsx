import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { GuideGameMode } from "@/client/ui/game-guide/guide-game-mode";
import { GamePicture } from "@/client/ui/game-picture";
import { playInterfaceSound } from "@/client/ui/interface-sounds/interface-sounds";
import { useOutOfTimeSound } from "@/client/ui/in-game/out-of-time-sound/use-out-of-time-sound";
import type {
  CommandAnswer,
  ManagerCommand,
  ManagerDecision,
} from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { Desk } from "./desk/desk";
import { HowToWinPlaque } from "./how-to-win-plaque";
import { NextFight } from "./next-fight";
import { OfficeContext } from "./office-context";
import { OfficeDialog } from "./office-dialog";
import styles from "./office-scene.module.scss";
import { OfficeStatus } from "./office-status";
import { officePicture } from "./pictures/office-pictures";
import { useOfficePages } from "./use-office-pages";

// The manager options stage. The office, with the next fight on its monitor, is always the home view, and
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
  const isPageOpen = officePages.openPages.length > 0;
  const [notice, setNotice] = useState("");
  const [turnedPages, setTurnedPages] = useState({ newspaper: 0, clipboard: 0 });
  const { weekNumber, office } = gameView;
  useOutOfTimeSound(gameView.managerOptionsSecondsRemaining);
  const statusReference = useRef<HTMLDivElement>(null);
  const statusHeight = useMeasuredHeight(statusReference);

  const sendDecision = useCallback(
    async (decision: ManagerDecision, requestId: string) => {
      const answer = await onSendCommand({ requestId, weekNumber, decision });
      playInterfaceSound(answer.isAccepted ? "accepted" : "refused");
      return answer;
    },
    [onSendCommand, weekNumber],
  );

  function goBack(): void {
    playInterfaceSound("close-page");
    setNotice("");
    void officePages.goBack();
  }

  function returnToDesk(newNotice = ""): void {
    setNotice(newNotice);
    officePages.closeAll();
  }

  return (
    <GuideGameMode value={gameView.gameMode}>
      <OfficeContext
        value={{
          gameView,
          sendDecision,
          returnToDesk,
          leaveForFighter: officePages.leaveForFighter,
          openPage(page) {
            playInterfaceSound("open-page");
            setNotice("");
            officePages.openPage(page);
          },
          openPageNames: officePages.openPages.map(({ page }) => page.name),
          turnedPages,
          turnToPage: (paper, pageIndex) =>
            setTurnedPages((pages) => ({ ...pages, [paper]: pageIndex })),
        }}
      >
        {/* The dialog opens below the status strip, which stays in view. */}
        <div
          className={styles.office}
          style={{ "--office-status-height": `${statusHeight}px` } as CSSProperties}
        >
          <div ref={statusReference} className={styles.statusDock} inert={isPageOpen}>
            <OfficeStatus onSetReady={onSetReady} />
            <div className={styles.notices}>
              {office.hasGivenUp && (
                <p className={styles.notice}>
                  You have given up. You can look around, but not act.
                </p>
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

          <GamePicture image={officePicture} className={styles.ambientLight} />
          {/* The office is one picture, and everything on it is placed in that picture's own pixels, so it
            all stays on its spot at every size. */}
          <div className={styles.sceneSpace} inert={isPageOpen}>
            <div className={styles.officeScene} data-first-week={weekNumber === 1}>
              <div className={styles.wall}>
                <GamePicture image={officePicture} className={styles.officeArt} />
                <HowToWinPlaque />
                <div className={styles.monitorPage}>
                  <NextFight />
                </div>
              </div>
              <div className={styles.desk}>
                <Desk />
              </div>
              <p role="status" className={styles.passingNotice}>
                {notice}
              </p>
            </div>
          </div>

          <OfficeDialog
            officePages={officePages}
            onBack={goBack}
            onReturnToDesk={() => {
              playInterfaceSound("close-page");
              returnToDesk();
            }}
          />
        </div>
      </OfficeContext>
    </GuideGameMode>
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
