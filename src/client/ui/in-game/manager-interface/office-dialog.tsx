import { EvidencePage } from "./evidence-page";
import { FighterPage } from "./fighter-page";
import { HowToWinPage } from "./how-to-win-page";
import { IntelPage } from "./intel-page";
import { JobSeekersPage } from "./job-seekers-page";
import { LoanSharkPage } from "./loan-shark-page";
import styles from "./manager-interface.module.scss";
import { MyActionsPage } from "./my-actions-page";
import { NextFightPage } from "./next-fight-page";
import { useOffice } from "./office-context";
import type { OfficePage } from "./office-page";
import { OfficeSheet } from "./office-sheet";
import { OrderPage } from "./order-page";
import { PhoneHistoryPage } from "./phone-history-page";
import { ProfessionalPage } from "./professional-page";
import { RivalPage } from "./rival-page";
import { SchedulePage } from "./schedule-page";
import { StaffPage } from "./staff-page";
import type { OfficePages } from "./use-office-pages";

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
  const { dialogReference, scrollReference, openPages, closeAll } = officePages;
  const currentPage = openPages.at(-1)?.page;

  return (
    <dialog
      ref={dialogReference}
      className={styles.officeDialog}
      aria-label="Office"
      // The browser reports a close a moment late, when another page may already be open.
      onClose={(event) => {
        if (!event.currentTarget.open) closeAll();
      }}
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
      <OfficeSheet pageName={currentPage?.name} scrollReference={scrollReference}>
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
      </OfficeSheet>
    </dialog>
  );
}

function PageContent({ page }: { page: OfficePage }) {
  switch (page.name) {
    case "next-fight":
      return <NextFightPage />;
    case "schedule":
      return <SchedulePage />;
    case "my-actions":
      return <MyActionsPage />;
    case "phone-history":
      return <PhoneHistoryPage />;
    case "job-seekers":
      return <JobSeekersPage />;
    case "staff":
      return <StaffPage />;
    case "intel":
      return <IntelPage initialSection={page.section} />;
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
