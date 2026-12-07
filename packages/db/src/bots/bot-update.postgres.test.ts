import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "../database/client.js";
import { createDb } from "../database/client.js";
import { runAsSystem, runAsTenant } from "../database/row-security.js";
import { commitBotUpdate } from "./bot-update.js";

const databaseUrl = process.env.DATABASE_URL;
const describePostgres = process.env.VERIFY_DATABASE && databaseUrl ? describe : describe.skip;

describePostgres("commitBotUpdate with concurrent edits (PostgreSQL)", () => {
  const suffix = `${process.pid}-${Date.now()}`;
  const ids = {
    organizationId: `bot-style-org-${suffix}`,
    spaceId: `bot-style-space-${suffix}`,
    userId: `bot-style-user-${suffix}`,
    threadId: `bot-style-thread-${suffix}`,
    botId: `bot-style-bot-${suffix}`,
  };
  let db: ReturnType<typeof createDb>;
  let prisma: PrismaClient;

  beforeAll(async () => {
    db = createDb(databaseUrl!);
    prisma = db.prisma;
    await runAsSystem("test fixture", async () => {
      await prisma.organization.create({
        data: {
          id: ids.organizationId,
          name: "Style",
          slug: ids.organizationId,
          createdAt: new Date(),
        },
      });
      await prisma.space.create({
        data: { id: ids.spaceId, organizationId: ids.organizationId, name: "General" },
      });
      await prisma.user.create({
        data: {
          id: ids.userId,
          name: ids.userId,
          email: `${ids.userId}@rakazo.test`,
          emailVerified: false,
        },
      });
      await prisma.bot.create({
        data: {
          id: ids.botId,
          spaceId: ids.spaceId,
          userId: ids.userId,
          name: "Chief",
          color: "#000",
          avatarSet: "organic",
        },
      });
      await prisma.thread.create({
        data: { id: ids.threadId, spaceId: ids.spaceId, userId: ids.userId, botId: ids.botId },
      });
    });
  });

  afterAll(async () => {
    if (!db) return;
    await runAsSystem("test cleanup", async () => {
      await prisma.organization.deleteMany({ where: { id: ids.organizationId } });
      await prisma.user.deleteMany({ where: { id: ids.userId } });
    });
    await prisma.$disconnect();
    await db.pool.end();
  });

  it("keeps a newer avatar when a stale editor saves a shape", async () => {
    await runAsSystem("test fixture", () =>
      prisma.bot.update({ where: { id: ids.botId }, data: { color: "#123456" } }),
    );
    await expect(
      runAsTenant({ spaceId: ids.spaceId, userId: ids.userId }, () =>
        commitBotUpdate({
          prisma,
          notify: async () => undefined,
          spaceId: ids.spaceId,
          threadId: ids.threadId,
          botId: ids.botId,
          emitBotUpdated: true,
          expectedSettings: { color: "#654321" },
          data: { color: "#654321::shape_1" },
        }),
      ),
    ).rejects.toMatchObject({ code: "P2025" });
    const saved = await runAsSystem("test fixture", () =>
      prisma.bot.findUniqueOrThrow({ where: { id: ids.botId }, select: { color: true } }),
    );
    expect(saved.color).toBe("#123456");
  });

  it("changes the disabled tools only if the stored list is still current", async () => {
    const updateTools = (expected: string[], next: string[]) =>
      runAsTenant({ spaceId: ids.spaceId, userId: ids.userId }, () =>
        commitBotUpdate({
          prisma,
          notify: async () => undefined,
          spaceId: ids.spaceId,
          threadId: ids.threadId,
          botId: ids.botId,
          emitBotUpdated: false,
          expectedDisabledBuiltinTools: expected,
          data: { disabledBuiltinTools: next },
        }),
      );

    await updateTools([], ["web_fetch"]);
    await expect(updateTools([], ["remember"])).rejects.toMatchObject({ code: "P2025" });
    const bot = await runAsTenant({ spaceId: ids.spaceId, userId: ids.userId }, () =>
      prisma.bot.findUniqueOrThrow({ where: { id: ids.botId } }),
    );
    expect(bot.disabledBuiltinTools).toEqual(["web_fetch"]);
  });
});
