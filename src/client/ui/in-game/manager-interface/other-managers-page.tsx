import { AlbumSpread, sortByName } from "./album-spread";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";

export function OtherManagersPage() {
  const { rivals } = useOffice().gameView.office;

  return (
    <>
      <PageTitle isHidden>Other Managers</PageTitle>
      <AlbumSpread
        layout="fewLarge"
        people={sortByName(rivals).map(({ id, name, portrait, hasGivenUp }) => ({
          id,
          name,
          portrait,
          crossedOutBecause: hasGivenUp ? "has given up" : undefined,
          page: { name: "rival", rivalId: id },
        }))}
      />
    </>
  );
}
