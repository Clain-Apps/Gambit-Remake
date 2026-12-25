import type { OfficePage } from "./office-page";

const liftMilliseconds = 320;
const putDownMilliseconds = 240;

// The newspaper, the clipboard, the phone and the albums are picked up from where they lie: the one in the hand
// starts exactly over the one on the desk, at the same size and tilt. Anything else has no object, and
// does not move.
export function liftFromDesk(dialog: HTMLDialogElement, pageName: OfficePage["name"]): void {
  const move = findMove(dialog, pageName);
  move?.heldObject.animate([{ transform: move.placeOnDesk }, { transform: "none" }], {
    duration: liftMilliseconds,
    easing: "cubic-bezier(0.2, 0.8, 0.3, 1)",
  });
}

// Resolves when the object lies on the desk again.
export async function putBackOnDesk(
  dialog: HTMLDialogElement,
  pageName: OfficePage["name"],
): Promise<void> {
  const move = findMove(dialog, pageName);
  if (move === undefined) return;
  // Lets the office come back into view, and takes no more presses.
  dialog.dataset.puttingDown = "";
  const animation = move.heldObject.animate(
    [{ transform: "none" }, { transform: move.placeOnDesk }],
    { duration: putDownMilliseconds, easing: "ease-in-out", fill: "forwards" },
  );
  // Rejects when the office goes away first, which ends the move just as well.
  await animation.finished.catch(() => undefined);
}

function findMove(dialog: HTMLDialogElement, pageName: OfficePage["name"]) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
  const heldObject = dialog.querySelector<HTMLElement>("[data-held-object]");
  const deskObject = document.querySelector<HTMLElement>(`[data-lifts-to="${pageName}"]`);
  if (heldObject === null || deskObject === null) return undefined;

  const held = readMiddle(heldObject);
  const resting = readMiddle(deskObject);
  const tilt = getComputedStyle(deskObject).getPropertyValue("--turn");
  // An album lies closed on the desk, so there it is only as wide as its cover.
  const heldCover = heldObject.querySelector<HTMLElement>("[data-held-cover]");
  const scale = deskObject.offsetWidth / (heldCover ?? heldObject).offsetWidth;
  // It is also a squarer book there than it is in the hand.
  const scaleUpwards =
    heldCover === null ? scale : deskObject.offsetHeight / heldCover.offsetHeight;
  const coverOffset =
    heldCover === null
      ? 0
      : heldCover.offsetLeft + heldCover.offsetWidth / 2 - heldObject.offsetWidth / 2;
  const placeOnDesk = `translate(${resting.x - held.x}px, ${resting.y - held.y}px) rotate(${tilt}) scale(${scale}, ${scaleUpwards}) translateX(${-coverOffset}px)`;
  return { heldObject, placeOnDesk };
}

// Turning something does not move its middle.
function readMiddle(element: HTMLElement): { x: number; y: number } {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}
