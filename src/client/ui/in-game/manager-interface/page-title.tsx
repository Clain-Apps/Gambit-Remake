import type { ReactNode } from "react";

// Takes focus when its page opens, so a screen reader announces where the player is.
// Hide it on a page that already says what it is.
export function PageTitle({
  children,
  isHidden = false,
}: {
  children: ReactNode;
  isHidden?: boolean;
}) {
  return (
    <h2 tabIndex={-1} data-page-title className={isHidden ? "visually-hidden" : undefined}>
      {children}
    </h2>
  );
}
