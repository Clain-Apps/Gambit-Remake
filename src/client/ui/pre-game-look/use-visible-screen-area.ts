import { useEffect, useState, type CSSProperties } from "react";

// The part of the screen that a phone's keyboard leaves in view, as CSS variables. Browsers do not
// take the keyboard into account when they measure the height of a page.
export function useVisibleScreenArea(): CSSProperties {
  const [visibleScreenArea, setVisibleScreenArea] = useState<CSSProperties>({});

  useEffect(() => {
    const visibleScreen = window.visualViewport;
    if (visibleScreen === null) return;

    function measure(): void {
      // Zooming in also shrinks what is in view, and must not rearrange the screen.
      const { scale, offsetTop, height } = visibleScreen!;
      if (scale > 1.01) return;
      const area = { "--visible-top": `${offsetTop}px`, "--visible-height": `${height}px` };
      setVisibleScreenArea(area as CSSProperties);
    }

    measure();
    visibleScreen.addEventListener("resize", measure);
    visibleScreen.addEventListener("scroll", measure);
    return () => {
      visibleScreen.removeEventListener("resize", measure);
      visibleScreen.removeEventListener("scroll", measure);
    };
  }, []);

  return visibleScreenArea;
}
