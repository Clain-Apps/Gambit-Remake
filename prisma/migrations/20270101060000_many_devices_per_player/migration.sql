-- A browser belonged to one player. Now a device can have several players, and a player several devices.
CREATE TABLE "DevicePlayer" (
    "deviceFingerprint" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "firstUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastIpAddress" TEXT,
    "lastDevice" TEXT,
    "lastLanguage" TEXT,

    CONSTRAINT "DevicePlayer_pkey" PRIMARY KEY ("deviceFingerprint","playerId")
);

INSERT INTO "DevicePlayer" ("deviceFingerprint", "playerId", "firstUsedAt", "lastUsedAt", "lastIpAddress", "lastDevice", "lastLanguage")
SELECT b."fingerprint", b."playerId", p."firstSeenAt", b."lastSeenAt", p."lastIpAddress", p."lastDevice", p."lastLanguage"
FROM "BrowserKey" b JOIN "Player" p ON p."id" = b."playerId";

CREATE TABLE "LinkRequest" (
    "id" TEXT NOT NULL,
    "fromPlayerId" TEXT NOT NULL,
    "toPlayerId" TEXT NOT NULL,
    "deviceKind" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "answer" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LinkRequest_pkey" PRIMARY KEY ("id")
);

-- Filled in from the name, roughly; each is put right the next time that player is seen.
ALTER TABLE "Player" ADD COLUMN "normalizedName" TEXT;
UPDATE "Player" SET "normalizedName" = lower(regexp_replace("name", '[^[:alnum:]]', '', 'g'));
ALTER TABLE "Player" ALTER COLUMN "normalizedName" SET NOT NULL;

ALTER TABLE "Player" DROP COLUMN "lastBrowserKey",
DROP COLUMN "lastDevice",
DROP COLUMN "lastIpAddress",
DROP COLUMN "lastLanguage";

DROP TABLE "BrowserKey";

CREATE UNIQUE INDEX "LinkRequest_fromPlayerId_key" ON "LinkRequest"("fromPlayerId");
CREATE INDEX "Player_normalizedName_idx" ON "Player"("normalizedName");

ALTER TABLE "DevicePlayer" ADD CONSTRAINT "DevicePlayer_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LinkRequest" ADD CONSTRAINT "LinkRequest_fromPlayerId_fkey" FOREIGN KEY ("fromPlayerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;
