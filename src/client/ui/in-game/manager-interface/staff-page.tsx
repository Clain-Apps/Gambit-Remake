import { StaffNames } from "./desk/staff-clipboard";
import { PageTitle } from "./page-title";

// The clipboard in the hand. Your fighters are in the Known Fighters album.
export function StaffPage() {
  return (
    <>
      <PageTitle isHidden>Staff</PageTitle>
      <StaffNames isHeldUp />
    </>
  );
}
