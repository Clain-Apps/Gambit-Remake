import { useRef, useState } from "react";
import { AbilityCard } from "./ability-card/ability-card";
import type { ParticipantRole } from "./ability-card/resolve-participant";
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
import { OfficeSheet } from "./office-sheet";
import { PhoneHistoryPage } from "./phone-history-page";
import { ProfessionalPage } from "./professional-page";
import { RivalPage } from "./rival-page";
import { SchedulePage } from "./schedule-page";
import { StaffPage } from "./staff-page";
import type { OfficePages } from "./use-office-pages";

// Pressing anywhere outside a page leaves it, which shows whatever was open underneath. An ability goes
// all the way back to the desk, and choosing somebody for one goes back to the ability.
export function OfficeDialog({
  officePages,
  notice,
  onBack,
  onReturnToDesk,
}: {
  officePages: OfficePages;
  notice: string;
  onBack(): void;
  onReturnToDesk(): void;
}) {
  const { gameView } = useOffice();
  const { dialogReference, scrollReference, openPages, closeAll } = officePages;
  const currentPage = openPages.at(-1)?.page;
  const previousPage = openPages.at(-2)?.page;
  // Only ever for the ability on top, because nothing else can be opened while choosing.
  const [roleBeingChosen, setRoleBeingChosen] = useState<ParticipantRole | null>(null);
  const didPressStartOutside = useRef(false);

  function leaveCurrentPage(): void {
    if (roleBeingChosen !== null) setRoleBeingChosen(null);
    else if (currentPage?.name === "order") onReturnToDesk();
    else onBack();
  }

  function describeWayOut(): string {
    if (currentPage?.name === "order") {
      return roleBeingChosen === null ? "Close" : `Back to ${readPageTitle(gameView, currentPage)}`;
    }
    return previousPage === undefined
      ? "Close"
      : `Back to ${readPageTitle(gameView, previousPage)}`;
  }

  return (
    <dialog
      ref={dialogReference}
      className={styles.officeDialog}
      aria-label="Office"
      // The Escape key, or a phone's back button.
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        leaveCurrentPage();
      }}
      // A drag that starts on the page and ends beside it, such as selecting text, is not a press outside.
      onPointerDown={({ target }) => {
        didPressStartOutside.current = isOutsidePage(target);
      }}
      onClick={({ target }) => {
        if (didPressStartOutside.current && isOutsidePage(target)) leaveCurrentPage();
      }}
      // The browser reports a close a moment late, when another page may already be open.
      onClose={(event) => {
        if (event.currentTarget.open) return;
        setRoleBeingChosen(null);
        closeAll();
      }}
    >
      {/* For a screen reader, which cannot press outside. */}
      <button type="button" className="visually-hidden" onClick={leaveCurrentPage}>
        {describeWayOut()}
      </button>
      <OfficeSheet pageName={currentPage?.name} scrollReference={scrollReference}>
        <p role="status" className={styles.notice}>
          {openPages.length > 0 && notice}
        </p>
        {openPages.map(({ key, page }, index) => {
          const isCurrent = index === openPages.length - 1;
          return (
            <div key={key} hidden={!isCurrent} data-current-page={isCurrent || undefined}>
              <PageContent
                page={page}
                roleBeingChosen={isCurrent ? roleBeingChosen : null}
                onChooseRole={setRoleBeingChosen}
              />
            </div>
          );
        })}
      </OfficeSheet>
    </dialog>
  );
}

function isOutsidePage(target: EventTarget): boolean {
  return target instanceof Element && target.closest("[data-sheet], button") === null;
}

function PageContent({
  page,
  roleBeingChosen,
  onChooseRole,
}: {
  page: OfficePage;
  roleBeingChosen: ParticipantRole | null;
  onChooseRole(role: ParticipantRole | null): void;
}) {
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
        <AbilityCard
          abilityName={page.abilityName}
          initialPerformerId={page.performerId}
          initialTargetId={page.targetId}
          roleBeingChosen={roleBeingChosen}
          onChooseRole={onChooseRole}
        />
      );
  }
}
