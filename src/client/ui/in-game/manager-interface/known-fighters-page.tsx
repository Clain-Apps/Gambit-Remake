import { AlbumSpread } from "./album-spread";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";

// Every fighter you have heard of, by name and yours first. What you know about each is on their card.
export function KnownFightersPage() {
  const { fighters } = useOffice().gameView.office;
  const sortedFighters = fighters.toSorted(
    (first, second) =>
      Number(second.isYours) - Number(first.isYours) ||
      first.name.localeCompare(second.name, "en", { sensitivity: "base" }) ||
      first.id.localeCompare(second.id),
  );

  return (
    <>
      <PageTitle isHidden>Known Fighters</PageTitle>
      <AlbumSpread fighters={sortedFighters} />
    </>
  );
}
