import { createContext, useContext, useEffect, useEffectEvent } from "react";

// Takes what Back should do, and returns how to take it away again.
export type AddBackStep = (goBack: () => void) => () => void;

// Without a bar above, such as in a lab, there is nothing to add to.
export const BackStepContext = createContext<AddBackStep>(() => () => {});

// For something that opens within a screen: while it is open, the bar's Back closes it instead of
// leaving the screen.
export function useBackStep(isOpen: boolean, goBack: () => void): void {
  const addBackStep = useContext(BackStepContext);
  const goBackNow = useEffectEvent(goBack);

  useEffect(() => {
    if (isOpen) return addBackStep(() => goBackNow());
  }, [isOpen, addBackStep]);
}
