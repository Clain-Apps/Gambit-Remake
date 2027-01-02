ALTER TABLE "Passkey"
    ADD COLUMN "aaguid" TEXT,
    ADD COLUMN "attachment" TEXT,
    ADD COLUMN "isSyncable" BOOLEAN,
    ADD COLUMN "isBackedUp" BOOLEAN,
    ADD COLUMN "createdOnFingerprint" TEXT,
    ADD COLUMN "createdOnDevice" TEXT,
    ADD COLUMN "lastUsedAt" TIMESTAMP(3),
    ADD COLUMN "lastUsedFingerprint" TEXT,
    ADD COLUMN "lastUsedDevice" TEXT;
