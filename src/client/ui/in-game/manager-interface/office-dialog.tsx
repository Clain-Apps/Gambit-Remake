import { ActivityPage } from "./activity-list";
import { ContactsPage } from "./contacts-page";
import { EvidencePage } from "./evidence-page";
import { FighterPage } from "./fighter-page";
import { HowToWinPage } from "./how-to-win-page";
import { IntelPage } from "./intel-page";
import { JobSeekersPage } from "./job-seekers-page";
import { LoanSharkPage } from "./loan-shark-page";
import styles from "./manager-interface.module.scss";
import { MyActionsPage } from "./my-actions-page";
import { MyTeamPage } from "./my-team-page";
import { useOffice } from "./office-context";
import type { OfficePage } from "./office-page";
import { OrderPage } from "./order-page";
import { ProfessionalPage } from "./professional-page";
import { RivalPage } from "./rival-page";
import { SchedulePage } from "./schedule-page";
import type { OfficePages } from "./use-office-pages";

// What each page is printed on, matching the thing on the desk or wall that opened it.
type PageLook = "phone" | "case-file" | "clipboard" | "newspaper" | "plaque" | "paperwork";

const pageLooks: Record<OfficePage["name"], PageLook> = {
  activity: "phone",
  contacts: "phone",
  intel: "case-file",
  fighter: "case-file",
  rival: "case-file",
  professional: "case-file",
  evidence: "case-file",
  "my-team": "clipboard",
  "job-seekers": "newspaper",
  "how-to-win": "plaque",
  schedule: "paperwork",
  "my-actions": "paperwork",
  "loan-shark": "paperwork",
  order: "paperwork",
};

export function OfficeDialog({
  officePages,
  notice,
  onBack,
}: {
  officePages: OfficePages;
  notice: string;
  onBack(): void;
}) {
  const { managerOptionsSecondsRemaining, office } = useOffice().gameView;
  const { dialogReference, openPages, closeAll } = officePages;
  const currentPage = openPages.at(-1)?.page;

  return (
    <dialog
      ref={dialogReference}
      className={styles.officeDialog}
      data-look={currentPage === undefined ? undefined : pageLooks[currentPage.name]}
      aria-label="Office"
      onClose={closeAll}
    >
      <div className={styles.dialogHeader}>
        {openPages.length > 1 ? (
          <button type="button" className={styles.dialogHeaderButton} onClick={onBack}>
            ‹ Back
          </button>
        ) : (
          <span />
        )}
        <span className={styles.dialogHeaderInfo}>
          {managerOptionsSecondsRemaining} seconds left, ${office.money}
        </span>
        <button type="button" className={styles.dialogHeaderButton} onClick={closeAll}>
          Close ×
        </button>
      </div>
      <div className={styles.dialogPage}>
        <p role="status" className={styles.notice}>
          {openPages.length > 0 && notice}
        </p>
        {openPages.map(({ key, page }, index) => {
          const isCurrent = index === openPages.length - 1;
          return (
            <div key={key} hidden={!isCurrent} data-current-page={isCurrent || undefined}>
              <PageContent page={page} />
            </div>
          );
        })}
      </div>
    </dialog>
  );
}

function PageContent({ page }: { page: OfficePage }) {
  switch (page.name) {
    case "schedule":
      return <SchedulePage />;
    case "my-actions":
      return <MyActionsPage />;
    case "activity":
      return <ActivityPage />;
    case "contacts":
      return <ContactsPage />;
    case "job-seekers":
      return <JobSeekersPage />;
    case "my-team":
      return <MyTeamPage />;
    case "intel":
      return <IntelPage />;
    case "evidence":
      return <EvidencePage />;
    case "loan-shark":
      return <LoanSharkPage />;
    case "how-to-win":
      return <HowToWinPage />;
    case "fighter":
      return <FighterPage fighterId={page.fighterId} />;
    case "rival":
      return <RivalPage rivalId={page.rivalId} />;
    case "professional":
      return <ProfessionalPage professionalId={page.professionalId} />;
    case "order":
      return (
        <OrderPage
          abilityName={page.abilityName}
          initialPerformerId={page.performerId}
          initialTargetId={page.targetId}
        />
      );
  }
}
