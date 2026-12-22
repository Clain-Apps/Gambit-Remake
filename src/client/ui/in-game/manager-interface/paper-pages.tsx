import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./manager-interface.module.scss";
import { usePageTurns } from "./use-page-turns";

const pixelsPerRem = 16;

// A list printed on paper: as many rows as fit on the sheet, and a corner to turn for the rest.
export function PaperPages<Item extends { id: string }>({
  items,
  label,
  rowHeightInRem,
  children,
}: {
  items: Item[];
  label: string;
  rowHeightInRem: number;
  children(item: Item): ReactNode;
}) {
  const listReference = useRef<HTMLUListElement>(null);
  const [rowsThatFit, setRowsThatFit] = useState(3);
  const { shownItems, pageNumber, pageCount, turnPage } = usePageTurns(items, rowsThatFit);

  useEffect(() => {
    const list = listReference.current;
    if (list === null) return;
    const observer = new ResizeObserver(() => {
      // A page hidden behind another one has no height.
      if (list.clientHeight === 0) return;
      const rows = Math.floor(list.clientHeight / (rowHeightInRem * pixelsPerRem));
      setRowsThatFit(Math.max(1, rows));
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [rowHeightInRem]);

  return (
    <>
      <ul ref={listReference} className={styles.paperList} aria-label={label}>
        {shownItems.map((item) => (
          <li key={item.id} style={{ height: `${rowHeightInRem}rem` }}>
            {children(item)}
          </li>
        ))}
      </ul>
      <div className={styles.pageTurns} hidden={pageCount === 1}>
        <button type="button" aria-label="Turn back a page" onClick={() => turnPage(-1)}>
          ‹ Back
        </button>
        <span role="status">
          Page {pageNumber} of {pageCount}
        </span>
        <button type="button" aria-label="Turn the page" onClick={() => turnPage()}>
          Next ›
        </button>
      </div>
    </>
  );
}
