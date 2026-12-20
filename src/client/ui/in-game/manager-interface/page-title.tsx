import type { ReactNode } from "react";

// Takes focus when its page opens, so a screen reader announces where the player is.
export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h2 tabIndex={-1} data-page-title>
      {children}
    </h2>
  );
}
