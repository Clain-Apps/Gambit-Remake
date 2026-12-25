import { maximumPublicity } from "@/shared-game-rules/publicity-rules";

// How famous a fighter is. Everybody can see it, and nothing is drawn for an unknown fighter.
export function PublicityStars({
  publicity,
  className,
}: {
  publicity: number;
  className?: string;
}) {
  if (publicity === 0) return null;
  return (
    <span className={className}>
      <span aria-hidden="true">★{publicity}</span>
      <span className="visually-hidden">
        publicity {publicity} of {maximumPublicity}
      </span>
    </span>
  );
}
