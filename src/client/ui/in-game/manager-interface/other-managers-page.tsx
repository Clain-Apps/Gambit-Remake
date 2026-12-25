import { BusinessCard } from "./desk/business-cards";
import cardStyles from "./desk/business-cards.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";

// The whole pile of business cards, for a game with too many rivals to lay them all out on the desk.
export function OtherManagersPage() {
  const { rivals } = useOffice().gameView.office;

  return (
    <>
      <PageTitle>Other Managers</PageTitle>
      <ul className={cardStyles.laidOut}>
        {rivals.map((rival) => (
          <li key={rival.id}>
            <BusinessCard rival={rival} />
          </li>
        ))}
      </ul>
    </>
  );
}
