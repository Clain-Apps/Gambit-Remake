-- How far each player has come.
ALTER TABLE "Player" ADD COLUMN "introducedAt" TIMESTAMP(3),
ADD COLUMN "gamesFinished" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "gamesWon" INTEGER NOT NULL DEFAULT 0;

-- Whoever played before there was an introduction does not need one.
UPDATE "Player" SET "introducedAt" = "firstSeenAt";

CREATE TABLE "Invite" (
    "code" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invite_pkey" PRIMARY KEY ("code")
);

CREATE TABLE "Visit" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "isNewcomer" BOOLEAN NOT NULL,
    "screen" TEXT NOT NULL,
    "arrival" TEXT NOT NULL,
    "hook" TEXT,
    "isInstalledApp" BOOLEAN NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Visit_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "JourneyStep" (
    "id" SERIAL NOT NULL,
    "visitId" TEXT NOT NULL,
    "step" TEXT NOT NULL,
    "detail" TEXT,
    "takenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JourneyStep_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Invite_playerId_idx" ON "Invite"("playerId");
CREATE INDEX "Visit_playerId_idx" ON "Visit"("playerId");
CREATE INDEX "Visit_startedAt_idx" ON "Visit"("startedAt");
CREATE INDEX "JourneyStep_visitId_idx" ON "JourneyStep"("visitId");

ALTER TABLE "Invite" ADD CONSTRAINT "Invite_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JourneyStep" ADD CONSTRAINT "JourneyStep_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
