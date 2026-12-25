import { useEffect } from "react";
import { playInterfaceSound } from "./interface-sounds";

const thingsToPress = "button, summary, a[href], select, input[type='checkbox']";

// Every button in Gambit ticks when it is pressed, without having to ask for it.
export function usePressSounds(): void {
  useEffect(() => {
    function playPress({ target }: MouseEvent): void {
      if (target instanceof Element && target.closest(thingsToPress)) playInterfaceSound("press");
    }

    // On the way down, so that it is also heard when the press takes the button away.
    document.addEventListener("click", playPress, true);
    return () => document.removeEventListener("click", playPress, true);
  }, []);
}
