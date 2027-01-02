import type { Metadata } from "next";
import { connection } from "next/server";
import { BehindLabDoor } from "@/app/behind-lab-door";
import { JourneyReportPage } from "@/client/ui/journey-report/journey-report-page";
import { buildJourneyReport } from "@/server/player-journey/build-journey-report";
import { createDatabaseJourneyRecords } from "@/server/player-journey/database-journey-records";

export const metadata: Metadata = {
  title: "Player journey",
  description: "How far new players get, and what works.",
  robots: { index: false },
};

const daysShown = 90;

export default function JourneyReportRoute() {
  return (
    <main id="main">
      <BehindLabDoor>
        <LatestJourneyReport />
      </BehindLabDoor>
    </main>
  );
}

async function LatestJourneyReport() {
  // Read afresh each time.
  await connection();
  const earliest = new Date();
  earliest.setDate(earliest.getDate() - daysShown);
  const visits = await createDatabaseJourneyRecords()?.listVisitsSince(earliest);

  return (
    <JourneyReportPage
      report={visits === undefined ? null : buildJourneyReport(visits, daysShown)}
    />
  );
}
