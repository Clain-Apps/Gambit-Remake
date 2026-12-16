import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "af-theme": DetailedHTMLProps<
        HTMLAttributes<HTMLElement> & { name?: "light" | "dark" },
        HTMLElement
      >;
      "af-heading": DetailedHTMLProps<
        HTMLAttributes<HTMLElement> & { level?: string | number },
        HTMLElement
      >;
      "af-panel": DetailedHTMLProps<
        HTMLAttributes<HTMLElement> & { tone?: "muted" | "accent" },
        HTMLElement
      >;
    }
  }
}
