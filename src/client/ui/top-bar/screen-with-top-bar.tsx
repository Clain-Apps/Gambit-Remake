import { useCallback, useState, type ReactNode } from "react";
import { useVisibleScreenArea } from "@/client/ui/pre-game-look/use-visible-screen-area";
import { BackStepContext, type AddBackStep } from "./back-step";
import styles from "./screen-with-top-bar.module.scss";
import { TopBar } from "./top-bar";

// Every screen a player sees, with the same bar above it. A screen can only cover the space it is given,
// so what is in the bar can be reached at any moment.
export function ScreenWithTopBar({
  onBack,
  profileButton,
  children,
}: {
  // One step out of the screen. Missing on the first one.
  onBack?: () => void;
  profileButton: ReactNode;
  children: ReactNode;
}) {
  const visibleScreenArea = useVisibleScreenArea();
  // The last one opened is the first to close.
  const [backSteps, setBackSteps] = useState<(() => void)[]>([]);
  const addBackStep = useCallback<AddBackStep>((goBack) => {
    setBackSteps((steps) => [...steps, goBack]);
    return () => setBackSteps((steps) => steps.filter((step) => step !== goBack));
  }, []);

  return (
    <div className={styles.screenWithTopBar} style={visibleScreenArea}>
      <TopBar onBack={backSteps.at(-1) ?? onBack} profileButton={profileButton} />
      <div className={styles.screen}>
        <BackStepContext value={addBackStep}>{children}</BackStepContext>
      </div>
    </div>
  );
}
