import { AlbumSpread, sortByName } from "./album-spread";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { jobSeekerPictures } from "./pictures/job-seeker-pictures";

// Every fighter you have heard of. Yours come first and have a fighter beside their name. What you know about each is on their card.
export function KnownFightersPage() {
  const { fighters } = useOffice().gameView.office;
  const sortedFighters = sortByName(fighters);
  const yoursFirst = [
    ...sortedFighters.filter(({ isYours }) => isYours),
    ...sortedFighters.filter(({ isYours }) => !isYours),
  ];

  return (
    <>
      <PageTitle isHidden>Known Fighters</PageTitle>
      <AlbumSpread
        layout="manySmall"
        people={yoursFirst.map(({ id, name, portrait, isYours, isDead }) => ({
          id,
          name,
          portrait,
          badge: isYours
            ? { image: jobSeekerPictures.Fighter, meaning: "your fighter" }
            : undefined,
          crossedOutBecause: isDead ? "dead" : undefined,
          page: { name: "fighter", fighterId: id },
        }))}
      />
    </>
  );
}
