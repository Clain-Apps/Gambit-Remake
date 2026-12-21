import { useLayoutEffect, useRef, useState, type RefObject } from "react";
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
  goBack(): void;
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

  function goBack(): void {
    isReturning.current = true;
    setOpenPages((pages) => pages.slice(0, -1));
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
      return;
    }
    if (!dialog.open) dialog.showModal();
    const focusTarget = isReturning.current ? currentPage?.focusedElement : null;
    const heading = dialog.querySelector<HTMLElement>("[data-current-page] [data-page-title]");
    const element = focusTarget?.isConnected ? focusTarget : heading;
    element?.focus({ preventScroll: true });
    const scrollTop = isReturning.current ? (currentPage?.scrollTop ?? 0) : 0;
    scrollReference.current?.scrollTo({ top: scrollTop, behavior: "instant" });
    // Only when the page changes, so that server updates never move focus or scrolling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKey]);

  return { dialogReference, scrollReference, openPages, openPage, goBack, closeAll };
}
