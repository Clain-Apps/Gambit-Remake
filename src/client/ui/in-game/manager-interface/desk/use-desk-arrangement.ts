import { useLayoutEffect, useRef, type RefObject } from "react";
import { arrangeDesk, deskSize, tabletop, type Arrangement } from "./arrange-desk";

export function useDeskArrangement(): RefObject<HTMLDivElement | null> {
  const reference = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const desk = reference.current;
    if (!desk) return;
    const surface = desk;
    let arrangement: Arrangement = {};
    let cash = "";
    let names: string[] = [];
    let pieces = new Map<string, HTMLElement>();
    let suppressClick = false;
    let drag:
      | { name: string; pointerId: number; startX: number; startY: number; before: Arrangement }
      | undefined;

    function collectPieces() {
      pieces = new Map();
      for (const element of surface.querySelectorAll<HTMLElement>("[data-lifts-to],[data-prop]")) {
        const name = element.dataset.liftsTo ?? element.dataset.prop;
        if (name) pieces.set(name, element);
      }
      names = [...pieces.keys()];
      cash = surface.querySelector<HTMLElement>("[data-cash]")?.dataset.cash ?? "wallet";
      if (drag) {
        if (!pieces.has(drag.name)) drag = undefined;
        else drag.before = arrangeDesk(names, cash, drag.before);
      }
      arrangement = arrangeDesk(names, cash, arrangement);
      paint();
    }

    function paint() {
      for (const [name, element] of pieces) {
        const object = arrangement[name];
        const { width, height } = deskSize(object);
        const style = element.style;
        style.left = (100 * object.x) / tabletop.width + "%";
        style.top = (100 * (object.y - tabletop.back)) / tabletop.depth + "%";
        style.width = (100 * width) / tabletop.width + "%";
        style.height = (100 * height) / tabletop.depth + "%";
        style.setProperty("--turn", object.angle + "deg");
      }
    }
    function start(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
      suppressClick = false;
      const piece = event.target.closest<HTMLElement>("[data-lifts-to],[data-prop]");
      const name = piece?.dataset.liftsTo ?? piece?.dataset.prop;
      if (!name) return;
      event.target.setPointerCapture(event.pointerId);
      drag = {
        name,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        before: arrangement,
      };
    }
    function move(event: PointerEvent) {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const horizontal = event.clientX - drag.startX;
      const vertical = event.clientY - drag.startY;
      if (!suppressClick && Math.hypot(horizontal, vertical) < 6) return;
      suppressClick = true;
      const bounds = surface.getBoundingClientRect();
      const horizontalScale = tabletop.width / bounds.width;
      const verticalScale = tabletop.depth / bounds.height;
      const original = drag.before[drag.name];
      const angle = Math.min(
        16,
        Math.max(-16, original.angle + (horizontal * horizontalScale) / 35),
      );
      // Start from the pickup positions so a slow drag does not keep pushing neighbours away.
      arrangement = arrangeDesk(names, cash, drag.before, {
        name: drag.name,
        x: original.x + horizontal * horizontalScale,
        y: original.y + vertical * verticalScale,
        angle,
      });
      paint();
    }
    function finish(event: PointerEvent) {
      if (event.pointerId !== drag?.pointerId) return;
      if (event.type === "pointercancel") {
        arrangement = arrangeDesk(names, cash, drag.before);
        paint();
      }
      drag = undefined;
    }
    function ignoreDragClick(event: MouseEvent) {
      if (suppressClick && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
      }
      suppressClick = false;
    }
    collectPieces();
    const observer = new MutationObserver(collectPieces);
    observer.observe(desk, { childList: true, subtree: true, attributeFilter: ["data-cash"] });
    desk.addEventListener("pointerdown", start);
    desk.addEventListener("pointermove", move);
    desk.addEventListener("pointerup", finish);
    desk.addEventListener("pointercancel", finish);
    desk.addEventListener("click", ignoreDragClick, true);
    return () => {
      observer.disconnect();
      desk.removeEventListener("pointerdown", start);
      desk.removeEventListener("pointermove", move);
      desk.removeEventListener("pointerup", finish);
      desk.removeEventListener("pointercancel", finish);
      desk.removeEventListener("click", ignoreDragClick, true);
    };
  }, []);
  return reference;
}
