import { connectDatabase } from "@app-framework/database";
import { PrismaClient } from "@/generated/prisma/client";
import { managerPortraits } from "@/shared-types/game/portrait";
import type { PlayerRecords } from "./player-records";

const getDatabase = connectDatabase((adapter) => new PrismaClient({ adapter }));

// Undefined without a database, as when developing without Docker. The game is then played as it
// always was, and nobody is offered a saved profile.
export function createDatabasePlayerRecords(): PlayerRecords | undefined {
  if (!process.env.DATABASE_URL?.trim()) {
    console.warn("DATABASE_URL is not set, so no player records are kept.");
    return undefined;
  }

  return {
    async findPlayerByBrowserKey(keyFingerprint) {
      const browserKey = await getDatabase().browserKey.findUnique({
        where: { fingerprint: keyFingerprint },
        include: { player: { include: { passkeys: { take: 1 } } } },
      });
      if (browserKey === null) return undefined;
      return { playerId: browserKey.playerId, hasPasskey: browserKey.player.passkeys.length > 0 };
    },

    async findProfile(playerId) {
      const player = await getDatabase().player.findUnique({ where: { id: playerId } });
      if (player === null) return undefined;
      const manager = managerPortraits.find((portrait) => portrait === player.manager);
      return { name: player.name, manager };
    },

    async rememberPlayer(playerId, keyFingerprint, { name, manager, ipAddress, device, language }) {
      const seenNow = {
        name,
        manager,
        lastBrowserKey: keyFingerprint,
        lastIpAddress: ipAddress,
        lastDevice: device,
        lastLanguage: language,
        lastSeenAt: new Date(),
      };
      const database = getDatabase();
      await database.$transaction([
        database.player.upsert({
          where: { id: playerId },
          create: { id: playerId, ...seenNow },
          update: seenNow,
        }),
        database.browserKey.upsert({
          where: { fingerprint: keyFingerprint },
          create: { fingerprint: keyFingerprint, playerId },
          update: { playerId, lastSeenAt: seenNow.lastSeenAt },
        }),
      ]);
    },

    async linkBrowserKey(keyFingerprint, playerId) {
      await getDatabase().browserKey.upsert({
        where: { fingerprint: keyFingerprint },
        create: { fingerprint: keyFingerprint, playerId },
        update: { playerId, lastSeenAt: new Date() },
      });
    },

    async addPasskey(passkey) {
      await getDatabase().passkey.create({
        data: { ...passkey, counter: BigInt(passkey.counter) },
      });
    },

    async findPasskey(credentialId) {
      const passkey = await getDatabase().passkey.findUnique({ where: { credentialId } });
      if (passkey === null) return undefined;
      return {
        credentialId,
        playerId: passkey.playerId,
        publicKey: new Uint8Array(passkey.publicKey),
        counter: Number(passkey.counter),
        transports: passkey.transports,
      };
    },

    async updatePasskeyCounter(credentialId, counter) {
      await getDatabase().passkey.update({
        where: { credentialId },
        data: { counter: BigInt(counter) },
      });
    },
  };
}
