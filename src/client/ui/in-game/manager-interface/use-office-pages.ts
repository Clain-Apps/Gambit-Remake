import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { liftFromDesk, putBackOnDesk } from "./lift-from-desk";
import type { OfficePage } from "./office-page";

type OpenPage = {
  key: number;
  page: OfficePage;
  // What to restore when the page is returned to.
  scrollTop: number;
  focusedElement: HTMLElement | null;
};

export type OfficePages = {
  dialogReference: RefObject<HTMLDialogElement | null>;
  // The part of the dialog that scrolls.
  scrollReference: RefObject<HTMLDivElement | null>;
  openPages: OpenPage[];
  openPage(page: OfficePage): void;
  // Shows the page underneath, or puts whatever is in the hand back on the desk.
  goBack(): Promise<void>;
  // Leaves the current page for a fighter's, at its top. One that is already open is returned to.
  leaveForFighter(fighterId: string): void;
  closeAll(): void;
};

// The open pages, oldest first. Earlier pages stay in place but hidden, so going back finds every
// filter and half-finished choice as it was left.
export function useOfficePages(): OfficePages {
  const dialogReference = useRef<HTMLDialogElement>(null);
  const scrollReference = useRef<HTMLDivElement>(null);
  const nextKey = useRef(1);
  const [openPages, setOpenPages] = useState<OpenPage[]>([]);
  const isReturning = useRef(false);
  const currentPage = openPages.at(-1);
  const currentKey = currentPage?.key;

  function openPage(page: OfficePage): void {
    const scrollTop = scrollReference.current?.scrollTop ?? 0;
    const focusedElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const key = nextKey.current;
    nextKey.current += 1;
    isReturning.current = false;
    setOpenPages((pages) => [
      ...pages.map((openPage, index) =>
        index === pages.length - 1 ? { ...openPage, scrollTop, focusedElement } : openPage,
      ),
      { key, page, scrollTop: 0, focusedElement: null },
    ]);
  }

  async function goBack(): Promise<void> {
    const dialog = dialogReference.current;
    if (dialog?.dataset.puttingDown !== undefined) return;
    if (dialog?.open && currentPage && openPages.length === 1) {
      await putBackOnDesk(dialog, currentPage.page.name);
    }
    isReturning.current = true;
    setOpenPages((pages) => pages.slice(0, -1));
  }

  function leaveForFighter(fighterId: string): void {
    const key = nextKey.current;
    nextKey.current += 1;
    // The album is already in the hand, so it is not lifted from the desk again.
    isReturning.current = true;
    setOpenPages((pages) => {
      const earlierPages = pages.slice(0, -1);
      const openIndex = earlierPages.findLastIndex(
        ({ page }) => page.name === "fighter" && page.fighterId === fighterId,
      );
      const fighterPage: OpenPage = {
        key: earlierPages[openIndex]?.key ?? key,
        page: { name: "fighter", fighterId },
        scrollTop: 0,
        focusedElement: null,
      };
      return [...(openIndex === -1 ? earlierPages : earlierPages.slice(0, openIndex)), fighterPage];
    });
  }

  function closeAll(): void {
    setOpenPages([]);
  }

  useLayoutEffect(() => {
    const dialog = dialogReference.current;
    if (dialog === null) return;
    if (currentKey === undefined) {
      // The browser puts focus back on whatever opened the dialog.
      dialog.close();
      delete dialog.dataset.puttingDown;
      // The next thing to be opened does not start where this one was put down.
      for (const animation of dialog.getAnimations({ subtree: true })) animation.cancel();
      return;
    }
    // Not a modal one, which would also take away the bar at the top. The office makes itself inert.
    if (!dialog.open) dialog.show();
    // An album that was already open does not open again.
    dialog.toggleAttribute("data-returning", isReturning.current);
    if (currentPage && !isReturning.current) liftFromDesk(dialog, currentPage.page.name);
    const focusTarget = isReturning.current ? currentPage?.focusedElement : null;
    const heading = dialog.querySelector<HTMLElement>("[data-current-page] [data-page-title]");
    const element = focusTarget?.isConnected ? focusTarget : heading;
    element?.focus({ preventScroll: true });
    const scrollTop = isReturning.current ? (currentPage?.scrollTop ?? 0) : 0;
    scrollReference.current?.scrollTo({ top: scrollTop, behavior: "instant" });
    // Only when the page changes, so that server updates never move focus or scrolling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKey]);

  return {
    dialogReference,
    scrollReference,
    openPages,
    openPage,
    goBack,
    leaveForFighter,
    closeAll,
  };
}
