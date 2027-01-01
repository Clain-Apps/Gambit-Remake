import type { Metadata } from "next";
import { connection } from "next/server";
import { JourneyReportPage } from "@/client/ui/journey-report/journey-report-page";
import { buildJourneyReport } from "@/server/player-journey/build-journey-report";
import { createDatabaseJourneyRecords } from "@/server/player-journey/database-journey-records";

export const metadata: Metadata = {
  title: "Player journey",
  description: "How far new players get, and what works.",
  robots: { index: false },
};

const daysShown = 90;

export default async function JourneyReportRoute() {
  // Read afresh each time.
  await connection();
  const earliest = new Date();
  earliest.setDate(earliest.getDate() - daysShown);
  const visits = await createDatabaseJourneyRecords()?.listVisitsSince(earliest);

  return (
    <main id="main">
      <JourneyReportPage
        report={visits === undefined ? null : buildJourneyReport(visits, daysShown)}
      />
    </main>
  );
}
