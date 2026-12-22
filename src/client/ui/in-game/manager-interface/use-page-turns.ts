import { useState } from "react";

// Shows a long list one page at a time, because paper has pages, not scrollbars. Turning past the
// last page starts again at the first.
export function usePageTurns<Item>(items: Item[], itemsPerPage: number) {
  const [chosenPageIndex, setPageIndex] = useState(0);
  const pageCount = Math.max(1, Math.ceil(items.length / itemsPerPage));
  // The list may have become shorter since the page was turned.
  const pageIndex = Math.min(chosenPageIndex, pageCount - 1);
  const firstItemIndex = pageIndex * itemsPerPage;

  return {
    pageNumber: pageIndex + 1,
    pageCount,
    firstItemIndex,
    shownItems: items.slice(firstItemIndex, firstItemIndex + itemsPerPage),
    turnPage(numberOfPages = 1): void {
      setPageIndex((pageIndex + numberOfPages + pageCount) % pageCount);
    },
  };
}
