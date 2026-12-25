import { useRef, useState, type MouseEvent } from "react";
import { AbilityCard } from "./ability-card/ability-card";
import type { ParticipantRole } from "./ability-card/resolve-participant";
import { EvidencePage } from "./evidence-page";
import { FighterPage } from "./fighter-page";
import { HowStatsWorkPage } from "./how-stats-work/how-stats-work-page";
import { HowToWinPage } from "./how-to-win-page";
import { JobSeekersPage } from "./job-seekers-page";
import { KnownFightersPage } from "./known-fighters-page";
import { LoanSharkPage } from "./loan-shark-page";
import styles from "./manager-interface.module.scss";
import { MyActionsPage } from "./my-actions-page";
import { useOffice } from "./office-context";
import { readPageTitle, type OfficePage } from "./office-page";
import { OfficeSheet } from "./office-sheet";
import { OtherManagersPage } from "./other-managers-page";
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
  onBack,
  onReturnToDesk,
}: {
  officePages: OfficePages;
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
      onPointerDown={(event) => {
        didPressStartOutside.current = isOutsidePage(event);
      }}
      onClick={(event) => {
        if (didPressStartOutside.current && isOutsidePage(event)) leaveCurrentPage();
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

// Goes by where the press was, because a picture can have empty edges that look like outside.
function isOutsidePage({
  target,
  currentTarget,
  clientX,
  clientY,
}: MouseEvent<HTMLDialogElement>): boolean {
  if (target instanceof Element && target.closest("button, input, select, summary, label")) {
    return false;
  }
  const pageArea = currentTarget.querySelector("[data-page-area]");
  if (pageArea === null) return true;
  const { left, right, top, bottom } = pageArea.getBoundingClientRect();
  return clientX < left || clientX > right || clientY < top || clientY > bottom;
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
    case "known-fighters":
      return <KnownFightersPage />;
    case "other-managers":
      return <OtherManagersPage />;
    case "evidence":
      return <EvidencePage />;
    case "loan-shark":
      return <LoanSharkPage />;
    case "how-to-win":
      return <HowToWinPage />;
    case "how-stats-work":
      return <HowStatsWorkPage />;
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
