import { AlbumSpread, sortByName } from "./album-spread";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";

// Every fighter you have heard of, yours included. What you know about each is on their card.
export function KnownFightersPage() {
  const { fighters } = useOffice().gameView.office;

  return (
    <>
      <PageTitle isHidden>Known Fighters</PageTitle>
      <AlbumSpread
        layout="manySmall"
        people={sortByName(fighters).map(({ id, name, portrait, isDead }) => ({
          id,
          name,
          portrait,
          crossedOutBecause: isDead ? "dead" : undefined,
          page: { name: "fighter", fighterId: id },
        }))}
      />
    </>
  );
}
