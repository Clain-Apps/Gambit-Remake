import { StaffNames } from "./desk/staff-clipboard";
import { PageTitle } from "./page-title";

// The clipboard in the hand.
export function StaffPage() {
  return (
    <>
      <PageTitle isHidden>Staff</PageTitle>
      <StaffNames isHeldUp />
    </>
  );
}
