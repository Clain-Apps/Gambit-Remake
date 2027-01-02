import { connectDatabase } from "@app-framework/database";
import {
  PrismaClient,
  type DevicePlayer as DevicePlayerModel,
  type LinkRequest as LinkRequestModel,
  type Passkey as PasskeyModel,
  type Player as PlayerModel,
} from "@/generated/prisma/client";
import { managerPortraits, type ManagerPortrait } from "@/shared-types/game/portrait";
import { createInviteCode } from "./invite-code";
import { normalizePlayerName } from "./player-name";
import type {
  KeptPasskey,
  KnownPlayer,
  LinkRequest,
  PlayerRecord,
  PlayerRecords,
} from "./player-records";

const getDatabase = connectDatabase((adapter) => new PrismaClient({ adapter }));

// Undefined without a database, as when developing without Docker. The game is then played as it
// always was, and nobody is offered a saved profile.
export function createDatabasePlayerRecords(): PlayerRecords | undefined {
  if (!process.env.DATABASE_URL?.trim()) {
    console.warn("DATABASE_URL is not set, so no player records are kept.");
    return undefined;
  }
  const withWhereabouts = { devices: true, passkeys: { take: 1 } } as const;

  return {
    async listDeviceProfiles(deviceFingerprint) {
      const uses = await getDatabase().devicePlayer.findMany({
        where: { deviceFingerprint },
        orderBy: { lastUsedAt: "desc" },
        include: { player: { include: { passkeys: { take: 1 } } } },
      });
      return uses.map(({ playerId, player }) => ({
        playerId,
        name: player.name,
        manager: readManager(player.manager),
        hasPasskey: player.passkeys.length > 0,
        experience: {
          isIntroduced: player.introducedAt !== null,
          gamesFinished: player.gamesFinished,
        },
      }));
    },

    async rememberPlayer(playerId, deviceFingerprint, details) {
      const { name, manager, ipAddress, device, language } = details;
      const now = new Date();
      const seenNow = {
        name,
        normalizedName: normalizePlayerName(name),
        manager,
        lastSeenAt: now,
      };
      const usedNow = {
        lastUsedAt: now,
        lastIpAddress: ipAddress,
        lastDevice: device,
        lastLanguage: language,
      };
      const database = getDatabase();
      await database.$transaction([
        database.player.upsert({
          where: { id: playerId },
          create: { id: playerId, ...seenNow },
          update: seenNow,
        }),
        database.devicePlayer.upsert({
          where: { deviceFingerprint_playerId: { deviceFingerprint, playerId } },
          create: { deviceFingerprint, playerId, ...usedNow },
          update: usedNow,
        }),
      ]);
    },

    async linkDevice(deviceFingerprint, playerId) {
      await getDatabase().devicePlayer.upsert({
        where: { deviceFingerprint_playerId: { deviceFingerprint, playerId } },
        create: { deviceFingerprint, playerId },
        update: { lastUsedAt: new Date() },
      });
    },

    async findPlayer(playerId) {
      const player = await getDatabase().player.findUnique({
        where: { id: playerId },
        include: withWhereabouts,
      });
      return player === null ? undefined : readKnownPlayer(player);
    },

    async findPlayersNamed(normalizedName) {
      const players = await getDatabase().player.findMany({
        where: { normalizedName },
        orderBy: { lastSeenAt: "desc" },
        include: withWhereabouts,
        take: 20,
      });
      return players.map(readKnownPlayer);
    },

    async isNameSaved(normalizedName) {
      const savedPlayer = await getDatabase().player.findFirst({
        where: { normalizedName, passkeys: { some: {} } },
        select: { id: true },
      });
      return savedPlayer !== null;
    },

    async mergePlayers(fromPlayerId, intoPlayerId) {
      await getDatabase().$transaction(async (database) => {
        const uses = await database.devicePlayer.findMany({ where: { playerId: fromPlayerId } });
        for (const use of uses) {
          const moved = { ...use, playerId: intoPlayerId };
          await database.devicePlayer.upsert({
            where: {
              deviceFingerprint_playerId: {
                deviceFingerprint: use.deviceFingerprint,
                playerId: intoPlayerId,
              },
            },
            create: moved,
            update: moved,
          });
        }
        await database.passkey.updateMany({
          where: { playerId: fromPlayerId },
          data: { playerId: intoPlayerId },
        });
        await database.invite.updateMany({
          where: { playerId: fromPlayerId },
          data: { playerId: intoPlayerId },
        });
        await database.visit.updateMany({
          where: { playerId: fromPlayerId },
          data: { playerId: intoPlayerId },
        });
        const from = await database.player.findUnique({ where: { id: fromPlayerId } });
        await database.player.update({
          where: { id: intoPlayerId },
          data: {
            gamesFinished: { increment: from?.gamesFinished ?? 0 },
            gamesWon: { increment: from?.gamesWon ?? 0 },
            ...(from?.introducedAt && { introducedAt: from.introducedAt }),
          },
        });
        await database.linkRequest.deleteMany({ where: { toPlayerId: fromPlayerId } });
        // Takes their devices and their own request with them.
        await database.player.deleteMany({ where: { id: fromPlayerId } });
      });
    },

    async markIntroduced(playerId) {
      await getDatabase().player.updateMany({
        where: { id: playerId, introducedAt: null },
        data: { introducedAt: new Date() },
      });
    },

    async addFinishedGame(playerId, hasWon) {
      await getDatabase().player.updateMany({
        where: { id: playerId },
        data: { gamesFinished: { increment: 1 }, ...(hasWon && { gamesWon: { increment: 1 } }) },
      });
    },

    async readInviteCode(playerId) {
      const invite = await getDatabase().invite.findFirst({
        where: { playerId },
        orderBy: { createdAt: "asc" },
      });
      if (invite !== null) return invite.code;
      const code = createInviteCode();
      await getDatabase().invite.create({ data: { code, playerId } });
      return code;
    },

    async findInviter(inviteCode) {
      const invite = await getDatabase().invite.findUnique({
        where: { code: inviteCode },
        include: { player: true },
      });
      if (invite === null) return undefined;
      const { id, name, manager } = invite.player;
      return { playerId: id, name, manager: readManager(manager) };
    },

    async deletePlayer(playerId) {
      const database = getDatabase();
      await database.$transaction([
        database.visit.deleteMany({ where: { playerId } }),
        database.linkRequest.deleteMany({ where: { toPlayerId: playerId } }),
        // Takes their devices, passkeys, invites and own request with them.
        database.player.deleteMany({ where: { id: playerId } }),
      ]);
    },

    async addLinkRequest(request) {
      await getDatabase().linkRequest.create({ data: request });
    },

    async findLinkRequestFrom(playerId) {
      const request = await getDatabase().linkRequest.findUnique({
        where: { fromPlayerId: playerId },
      });
      return request === null ? undefined : readLinkRequest(request);
    },

    async findLinkRequestTo(playerId) {
      const request = await getDatabase().linkRequest.findFirst({
        where: { toPlayerId: playerId, answer: null },
        orderBy: { createdAt: "desc" },
      });
      return request === null ? undefined : readLinkRequest(request);
    },

    async answerLinkRequest(requestId, answer) {
      await getDatabase().linkRequest.update({ where: { id: requestId }, data: { answer } });
    },

    async storedData(playerId) {
      const db = getDatabase();
      const [player, visits, invites, links] = await Promise.all([
        db.player.findUniqueOrThrow({ where: { id: playerId }, include: { devices: true } }),
        db.visit.count({ where: { playerId } }),
        db.invite.count({ where: { playerId } }),
        db.linkRequest.count({
          where: { OR: [{ fromPlayerId: playerId }, { toPlayerId: playerId }] },
        }),
      ]);
      const data = [
        {
          kind: "profile",
          label: player.name,
          value: "Player ID, name, sign-in devices and dates",
        },
      ];
      function add(kind: string, label: string, value: string) {
        data.push({ kind, label, value });
      }
      if (player.manager) add("manager", "Manager", player.manager);
      if (player.introducedAt) add("intro", "Introduction", "Completed or skipped");
      if (player.gamesFinished || player.gamesWon)
        add(
          "games",
          "Game record",
          player.gamesFinished + " finished, " + player.gamesWon + " won",
        );
      if (visits) add("visits", "Play activity", visits + " visits and their steps");
      if (invites) add("invites", "Invite links", String(invites));
      if (links) add("links", "Device requests", String(links));
      if (player.devices.some((device) => device.lastIpAddress))
        add("ip", "IP addresses", "Last address per device");
      if (player.devices.some((device) => device.lastDevice))
        add("browser", "Browser details", "Device and browser versions");
      if (player.devices.some((device) => device.lastLanguage))
        add("language", "Languages", "Browser preferences");
      return data;
    },
    async removeItem(playerId, kind, id) {
      const db = getDatabase();
      const where = { playerId };
      switch (kind) {
        case "key":
          return db.$transaction(
            async (tx) => {
              if ((await tx.passkey.count({ where })) < 2) return false;
              return (
                (await tx.passkey.deleteMany({ where: { playerId, credentialId: id } })).count === 1
              );
            },
            { isolationLevel: "Serializable" },
          );
        case "device":
          return (
            (await db.devicePlayer.deleteMany({ where: { playerId, deviceFingerprint: id } }))
              .count === 1
          );
        case "visits":
          await db.visit.deleteMany({ where });
          break;
        case "invites":
          await db.invite.deleteMany({ where });
          break;
        case "links":
          await db.linkRequest.deleteMany({
            where: { OR: [{ fromPlayerId: playerId }, { toPlayerId: playerId }] },
          });
          break;
        case "ip":
        case "language":
        case "browser":
          await db.devicePlayer.updateMany({
            where,
            data:
              kind === "ip"
                ? { lastIpAddress: null }
                : kind === "language"
                  ? { lastLanguage: null }
                  : { lastDevice: null },
          });
          break;
        case "manager":
        case "intro":
        case "games":
          await db.player.update({
            where: { id: playerId },
            data:
              kind === "manager"
                ? { manager: null }
                : kind === "intro"
                  ? { introducedAt: null }
                  : { gamesFinished: 0, gamesWon: 0 },
          });
          break;
        default:
          return false;
      }
      return true;
    },
    async addPasskey(passkey) {
      await getDatabase().passkey.create({
        data: { ...passkey, counter: BigInt(passkey.counter) },
      });
    },

    async renamePasskey(playerId, credentialId, label) {
      const renamed = await getDatabase().passkey.updateMany({
        where: { playerId, credentialId },
        data: { label },
      });
      return renamed.count === 1;
    },

    async listPasskeys(playerId) {
      const passkeys = await getDatabase().passkey.findMany({
        where: { playerId },
        orderBy: { createdAt: "asc" },
      });
      return passkeys.map(readKeptPasskey);
    },

    async findPasskey(credentialId) {
      const passkey = await getDatabase().passkey.findUnique({ where: { credentialId } });
      return passkey === null ? undefined : readKeptPasskey(passkey);
    },

    async recordPasskeyUse(
      credentialId,
      { localDevice, counter, isBackedUp, deviceFingerprint, device },
    ) {
      await getDatabase().passkey.update({
        where: { credentialId },
        data: {
          counter: BigInt(counter),
          isBackedUp,
          lastUsedAt: new Date(),
          deviceFingerprint: localDevice,
          lastUsedFingerprint: deviceFingerprint ?? null,
          lastUsedDevice: device,
        },
      });
    },

    async readPlayerRecord(playerId) {
      const player = await getDatabase().player.findUnique({
        where: { id: playerId },
        include: everythingAboutPlayer,
      });
      return player === null ? undefined : readPlayerRecord(player);
    },

    async listPlayerRecords(limit) {
      const players = await getDatabase().player.findMany({
        orderBy: { lastSeenAt: "desc" },
        include: everythingAboutPlayer,
        take: limit,
      });
      return players.map(readPlayerRecord);
    },
  };
}

const everythingAboutPlayer = {
  devices: { orderBy: { lastUsedAt: "desc" } },
  passkeys: { orderBy: { createdAt: "asc" } },
  linkRequests: true,
} as const;

function readKeptPasskey(passkey: PasskeyModel): KeptPasskey {
  return {
    credentialId: passkey.credentialId,
    deviceFingerprint: passkey.deviceFingerprint ?? undefined,
    label: passkey.label,
    playerId: passkey.playerId,
    publicKey: new Uint8Array(passkey.publicKey),
    counter: Number(passkey.counter),
    transports: passkey.transports,
    aaguid: passkey.aaguid ?? undefined,
    attachment: passkey.attachment ?? undefined,
    isSyncable: passkey.isSyncable ?? undefined,
    isBackedUp: passkey.isBackedUp ?? undefined,
    createdOnFingerprint: passkey.createdOnFingerprint ?? undefined,
    createdOnDevice: passkey.createdOnDevice ?? undefined,
    createdAt: passkey.createdAt,
    lastUsedAt: passkey.lastUsedAt ?? undefined,
    lastUsedFingerprint: passkey.lastUsedFingerprint ?? undefined,
    lastUsedDevice: passkey.lastUsedDevice ?? undefined,
  };
}

function readPlayerRecord(
  player: PlayerModel & {
    devices: DevicePlayerModel[];
    passkeys: PasskeyModel[];
    linkRequests: LinkRequestModel[];
  },
): PlayerRecord {
  const request = player.linkRequests.at(0);
  return {
    playerId: player.id,
    name: player.name,
    manager: readManager(player.manager),
    firstSeenAt: player.firstSeenAt,
    lastSeenAt: player.lastSeenAt,
    introducedAt: player.introducedAt ?? undefined,
    gamesFinished: player.gamesFinished,
    gamesWon: player.gamesWon,
    devices: player.devices.map((use) => ({
      deviceFingerprint: use.deviceFingerprint,
      firstUsedAt: use.firstUsedAt,
      lastUsedAt: use.lastUsedAt,
      ipAddress: use.lastIpAddress ?? undefined,
      device: use.lastDevice ?? undefined,
      language: use.lastLanguage ?? undefined,
    })),
    passkeys: player.passkeys.map(readKeptPasskey),
    linkRequest: request && {
      toPlayerId: request.toPlayerId,
      answer: readLinkAnswer(request.answer),
    },
  };
}

function readManager(manager: string | null): ManagerPortrait | undefined {
  return managerPortraits.find((portrait) => portrait === manager);
}

function readKnownPlayer(player: {
  id: string;
  name: string;
  firstSeenAt: Date;
  passkeys: unknown[];
  devices: { deviceFingerprint: string; lastIpAddress: string | null }[];
}): KnownPlayer {
  return {
    playerId: player.id,
    name: player.name,
    hasPasskey: player.passkeys.length > 0,
    firstSeenAt: player.firstSeenAt,
    deviceFingerprints: player.devices.map(({ deviceFingerprint }) => deviceFingerprint),
    ipAddresses: player.devices.flatMap(({ lastIpAddress }) => lastIpAddress ?? []),
  };
}

function readLinkRequest(
  request: Omit<LinkRequest, "answer"> & { answer: string | null },
): LinkRequest {
  const { id, fromPlayerId, toPlayerId, deviceKind, code, answer } = request;
  return { id, fromPlayerId, toPlayerId, deviceKind, code, answer: readLinkAnswer(answer) };
}

function readLinkAnswer(answer: string | null): LinkRequest["answer"] {
  return answer === "same" || answer === "different" ? answer : undefined;
}
