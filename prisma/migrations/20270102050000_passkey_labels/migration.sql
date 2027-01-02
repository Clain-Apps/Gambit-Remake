ALTER TABLE "Passkey" ADD COLUMN "deviceFingerprint" TEXT, ADD COLUMN "label" TEXT NOT NULL DEFAULT 'Passkey';
