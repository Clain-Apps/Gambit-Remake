import type { ReactNode } from "react";

// A missing observation means the fact is unknown. A learned zero is shown as a zero.
export function FactLine({
  label,
  observedInWeek,
  children,
}: {
  label: string;
  observedInWeek: number | undefined;
  children: ReactNode;
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {observedInWeek === undefined ? (
          "Unknown"
        ) : (
          <>
            {children} (seen in week {observedInWeek})
          </>
        )}
      </dd>
    </div>
  );
}
