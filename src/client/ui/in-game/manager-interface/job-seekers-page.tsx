import { Classifieds } from "./desk/newspaper";
import { PageTitle } from "./page-title";

// The Herald in the hand. An offer is made from a job seeker's card.
export function JobSeekersPage() {
  return (
    <>
      <PageTitle isHidden>Job Seekers</PageTitle>
      <Classifieds isHeldUp />
    </>
  );
}
