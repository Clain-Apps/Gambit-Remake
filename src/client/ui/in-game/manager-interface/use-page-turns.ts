import { useOffice } from "./office-context";

export type PaperWithPages = "newspaper" | "clipboard";

// Shows a long list one page at a time, because paper has pages, not scrollbars. Turning past the
// last page starts again at the first. The office remembers the page, so the paper lies on the desk
// open at the same place as in the hand.
export function usePageTurns<Item>(paper: PaperWithPages, items: Item[], itemsPerPage: number) {
  const { turnedPages, turnToPage } = useOffice();
  const pageCount = Math.max(1, Math.ceil(items.length / itemsPerPage));
  // The list may have become shorter since the page was turned.
  const pageIndex = Math.min(turnedPages[paper], pageCount - 1);
  const firstItemIndex = pageIndex * itemsPerPage;

  return {
    pageNumber: pageIndex + 1,
    pageCount,
    shownItems: items.slice(firstItemIndex, firstItemIndex + itemsPerPage),
    turnPage(): void {
      turnToPage(paper, (pageIndex + 1) % pageCount);
    },
  };
}
