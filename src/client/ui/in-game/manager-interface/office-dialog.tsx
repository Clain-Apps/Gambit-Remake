import { EvidencePage } from "./evidence-page";
import { FighterPage } from "./fighter-page";
import { HowToWinPage } from "./how-to-win-page";
import { IntelPage } from "./intel-page";
import { JobSeekersPage } from "./job-seekers-page";
import { LoanSharkPage } from "./loan-shark-page";
import styles from "./manager-interface.module.scss";
import { MyActionsPage } from "./my-actions-page";
import { useOffice } from "./office-context";
import { readPageTitle, type OfficePage } from "./office-page";
import { isShownOnCard, OfficeSheet } from "./office-sheet";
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
  const { gameView } = useOffice();
  const { managerOptionsSecondsRemaining, office } = gameView;
  const { dialogReference, scrollReference, openPages, closeAll } = officePages;
  const currentPage = openPages.at(-1)?.page;
  const previousPage = openPages.at(-2)?.page;
  const isOnCard = currentPage !== undefined && isShownOnCard(currentPage);

  return (
    <dialog
      ref={dialogReference}
      className={styles.officeDialog}
      aria-label="Office"
      // The Escape key, or a phone's back button.
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        void closeAll();
      }}
      // The browser reports a close a moment late, when another page may already be open.
      onClose={(event) => {
        if (!event.currentTarget.open) void closeAll();
      }}
    >
      {!isOnCard && (
        <div className={styles.dialogHeader}>
          {previousPage !== undefined ? (
            <button type="button" className={styles.dialogHeaderButton} onClick={onBack}>
              ‹ Back
            </button>
          ) : (
            <span />
          )}
          <span className={styles.dialogHeaderInfo}>
            {managerOptionsSecondsRemaining} seconds left, ${office.money}
          </span>
          <button
            type="button"
            className={styles.dialogHeaderButton}
            onClick={() => void closeAll()}
          >
            Close ×
          </button>
        </div>
      )}
      <OfficeSheet
        pageName={currentPage?.name}
        scrollReference={scrollReference}
        onPressOutside={() => void closeAll()}
        cardHeader={
          isOnCard && (
            <div className={styles.cardHeader}>
              <button type="button" className={styles.cardBack} onClick={onBack}>
                ‹ <span className="visually-hidden">Back to </span>
                {previousPage === undefined ? "Office" : readPageTitle(gameView, previousPage)}
              </button>
              <button
                type="button"
                className={styles.cardClose}
                aria-label="Close"
                onClick={() => void closeAll()}
              >
                ×
              </button>
            </div>
          )
        }
      >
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
