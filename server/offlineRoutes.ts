import type { Express } from "express";
import { z } from "zod";
import { eq, and, sql } from "drizzle-orm";
import { mysqlTable, int, varchar, longtext, primaryKey } from "drizzle-orm/mysql-core";
import superjson from "superjson";
import { getDb, withDatabase } from "./db.js";
import { users } from "../drizzle/schema.js";
import { createContext } from "./_core/context.js";
import { appRouter } from "./routers.js";
import { offlineActions } from "../shared/offlineActions.js";

const receipts = mysqlTable("offlineWriteReceipts", {
  userId: int("userId").notNull(), operationId: varchar("operationId", { length: 36 }).notNull(),
  result: longtext("result").notNull(),
}, table => [primaryKey({ columns: [table.userId, table.operationId] })]);
let ready: Promise<void> | undefined;

export function registerOfflineRoutes(app: Express) {
  app.post("/api/offline/apply", async (req, res) => {
    const ctx = await createContext({ req, res } as Parameters<typeof createContext>[0]);
    if (!ctx.user) { res.status(401).json({ error: "سجّل دخولك للمزامنة." }); return; }
    const parsed = z.object({ ownerId: z.number().int().positive(), key: z.string().uuid(),
      path: z.string().max(100), input: z.string().max(200000) }).safeParse(req.body);
    if (!parsed.success || !offlineActions.has(parsed.data.path)) { res.status(400).json({ error: "العملية دي محتاجة اتصال مباشر." }); return; }
    const { ownerId, key, path, input } = parsed.data;
    if (ownerId !== ctx.user.id) { res.status(403).json({ error: "افتح الحساب اللي حفظ التعديل." }); return; }
    try {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      if (!ready) {
        ready = db.execute(sql.raw("CREATE TABLE IF NOT EXISTS offlineWriteReceipts (userId INT NOT NULL, operationId VARCHAR(36) NOT NULL, result LONGTEXT NOT NULL, PRIMARY KEY(userId, operationId), FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE)")).then(() => {});
        ready.catch(() => { ready = undefined; });
      }
      await ready;
      const output = await db.transaction(async tx => {
        await tx.select({ id: users.id }).from(users).where(eq(users.id, ownerId)).for("update");
        const [saved] = await tx.select().from(receipts).where(and(eq(receipts.userId, ownerId), eq(receipts.operationId, key)));
        if (saved) return superjson.parse(saved.result);
        const result = await withDatabase(tx, async () => {
          const caller = appRouter.createCaller(ctx);
          const [group, action] = path.split(".");
          const procedure = (caller as unknown as Record<string, Record<string, (input: unknown) => Promise<unknown>>>)[group]?.[action];
          if (!procedure) throw new Error("Unknown action");
          const value = await procedure(superjson.parse(input));
          const [rows] = await tx.execute(sql.raw("SELECT LAST_INSERT_ID() AS createdId"));
          const createdId = Array.isArray(rows) ? Number((rows[0] as { createdId?: unknown })?.createdId) : undefined;
          return { value, createdId: path.endsWith(".create") || /\.create(Subject|Chapter|Lesson)$/.test(path) ? createdId : undefined };
        });
        await tx.insert(receipts).values({ userId: ownerId, operationId: key, result: superjson.stringify(result) });
        return result;
      });
      res.json({ success: true, output });
    } catch (error) {
      res.status(409).json({ error: error instanceof Error && /^[\u0600-\u06ff]/.test(error.message) ? error.message : "تعذّرت مزامنة التعديل. راجعه وحاول تاني." });
    }
  });
}