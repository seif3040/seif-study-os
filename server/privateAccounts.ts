import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { eq, sql } from "drizzle-orm";
import { mysqlTable, int, varchar, timestamp, uniqueIndex } from "drizzle-orm/mysql-core";
import { getDb } from "./db.js";
import { users } from "../drizzle/schema.js";
import { privateOwnerEmail } from "./privateAuth.js";

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => error ? reject(error) : resolve(key));
  });
}
export const privateAccounts = mysqlTable("privateAccounts", {
  userId: int("userId").primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [uniqueIndex("privateAccounts_email_unique").on(table.email)]);

let ready: Promise<void> | undefined;
async function database() {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة.");
  if (!ready) {
    ready = db.execute(sql.raw("CREATE TABLE IF NOT EXISTS privateAccounts (userId INT NOT NULL PRIMARY KEY, email VARCHAR(320) NOT NULL UNIQUE, passwordHash VARCHAR(255) NOT NULL, createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE)")).then(() => {});
    ready.catch(() => { ready = undefined; });
  }
  await ready;
  return db;
}
export async function hashAccountPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password, salt);
  return "scrypt$" + salt + "$" + hash.toString("hex");
}
export async function verifyAccountPassword(password: string, encoded: string) {
  const [algorithm, salt, expected] = encoded.split("$");
  if (algorithm !== "scrypt" || !/^[a-f0-9]{32}$/.test(salt ?? "") || !/^[a-f0-9]{128}$/.test(expected ?? "")) return false;
  const actual = await derive(password, salt);
  return timingSafeEqual(actual, Buffer.from(expected, "hex"));
}
export async function createPrivateAccount(input: { email: string; password: string; name: string }) {
  const email = input.email.trim().toLowerCase();
  if (email === privateOwnerEmail) throw new Error("الإيميل ده مستخدم بالفعل.");
  const db = await database();
  const passwordHash = await hashAccountPassword(input.password);
  return db.transaction(async tx => {
    const [existing] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (existing) throw new Error("الإيميل ده مستخدم بالفعل.");
    const [inserted] = await tx.insert(users).values({ openId: "private-user:" + randomUUID(), email, name: input.name, role: "user", loginMethod: "private-password" });
    await tx.insert(privateAccounts).values({ userId: inserted.insertId, email, passwordHash });
    return { email, name: input.name };
  });
}
export async function authenticatePrivateAccount(email: string, password: string) {
  const db = await database();
  const [record] = await db.select({ user: users, hash: privateAccounts.passwordHash }).from(privateAccounts)
    .innerJoin(users, eq(users.id, privateAccounts.userId)).where(eq(privateAccounts.email, email.trim().toLowerCase())).limit(1);
  if (!record) {
    await hashAccountPassword(password);
    return null;
  }
  if (!await verifyAccountPassword(password, record.hash)) return null;
  return record.user;
}