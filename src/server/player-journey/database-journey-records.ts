import { connectDatabase } from "@app-framework/database";
import { PrismaClient } from "@/generated/prisma/client";
import { hookNames } from "@/shared-types/player-journey/hooks";
import type { JourneyStepName } from "@/shared-types/player-journey/journey-steps";
import type { JourneyRecords } from "./journey-records";

const getDatabase = connectDatabase((adapter) => new PrismaClient({ adapter }));
const mostVisitsInReport = 20_000;

// Undefined without a database, and then nothing is recorded.
export function createDatabaseJourneyRecords(): JourneyRecords | undefined {
  if (!process.env.DATABASE_URL?.trim()) return undefined;

  return {
    async startVisit({ id, ...visit }) {
      await getDatabase().visit.upsert({
        where: { id },
        create: { id, ...visit },
        // Somebody stays a newcomer for the whole visit in which they arrived.
        update: { playerId: visit.playerId },
      });
    },

    async addStep(visitId, step, detail) {
      await getDatabase().journeyStep.create({ data: { visitId, step, detail } });
    },

    async listVisitsSince(earliest) {
      const visits = await getDatabase().visit.findMany({
        where: { startedAt: { gte: earliest } },
        orderBy: { startedAt: "desc" },
        take: mostVisitsInReport,
        include: { steps: { orderBy: { id: "asc" } } },
      });
      return visits.map(
        ({ playerId, isNewcomer, screen, arrival, hook, isInstalledApp, steps }) => ({
          playerId,
          isNewcomer,
          screen: screen === "phone" ? "phone" : "computer",
          arrival: arrival === "invited" ? "invited" : "by-themselves",
          hook: hookNames.find((name) => name === hook) ?? null,
          isInstalledApp,
          steps: steps.map(({ step, detail, takenAt }) => ({
            // Only ever written by addStep.
            step: step as JourneyStepName,
            detail,
            takenAt,
          })),
        }),
      );
    },

    async deleteVisitsBefore(latest) {
      await getDatabase().visit.deleteMany({ where: { startedAt: { lt: latest } } });
    },
  };
}
