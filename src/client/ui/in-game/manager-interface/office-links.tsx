import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import type { OfficePage } from "./office-page";

// The way to everything that is not this week's fight.
export function OfficeLinks() {
  const { gameView, openPage } = useOffice();
  const { jobSeekers, employees, fighters, evidence, loan } = gameView.office;
  const teamSize = employees.length + fighters.filter(({ isYours }) => isYours).length;
  const hasDebt = loan !== null && loan.debt > 0;

  const links: { label: string; page: OfficePage }[] = [
    { label: "Schedule", page: { name: "schedule" } },
    { label: "My Actions", page: { name: "my-actions" } },
    { label: "Phone: Activity", page: { name: "activity" } },
    { label: "Phone: Contacts", page: { name: "contacts" } },
    { label: `Job Seekers (${jobSeekers.length})`, page: { name: "job-seekers" } },
    { label: `My Team (${teamSize})`, page: { name: "my-team" } },
    { label: "Intel", page: { name: "intel" } },
    ...(evidence.length > 0
      ? [{ label: `Evidence (${evidence.length})`, page: { name: "evidence" } as const }]
      : []),
    {
      label: hasDebt ? `Loan Shark: you owe $${loan.debt}` : "Loan Shark",
      page: { name: "loan-shark" },
    },
    { label: "How to Win", page: { name: "how-to-win" } },
  ];

  return (
    <nav aria-label="Office" className={styles.buttonRow}>
      {links.map(({ label, page }) => (
        <button key={page.name} type="button" onClick={() => openPage(page)}>
          {label}
        </button>
      ))}
    </nav>
  );
}
