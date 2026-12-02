import { beforeEach, describe, expect, it, vi } from "vitest";
vi.hoisted(() => {
  process.env.PRIVATE_OWNER_EMAIL = "owner@example.test";
  process.env.PRIVATE_LOGIN_PASSWORD = "owner-test-password-long";
  process.env.JWT_SECRET = "test-private-session-key-long";
});
vi.mock("./db.js", () => ({
  getDb: vi.fn(),
  getUserByOpenId: vi.fn(),
}));
vi.mock("./_core/sdk.js", () => ({ sdk: { authenticateRequest: vi.fn(async () => ({ id: 1, email: "owner@example.test", role: "admin" })) } }));
import { hashAccountPassword, verifyAccountPassword } from "./privateAccounts";
import { createPrivateSession, readPrivateSession, privateOwnerOpenId } from "./privateAuth";
import { createContext } from "./_core/context";
import { getUserByOpenId } from "./db";
import { appRouter } from "./routers";

beforeEach(() => vi.clearAllMocks());
describe("independent private accounts", () => {
  it("uses salted password hashes and rejects a wrong password", async () => {
    const a = await hashAccountPassword("new-member-password");
    const b = await hashAccountPassword("new-member-password");
    expect(a).not.toBe(b);
    expect(a).not.toContain("new-member-password");
    expect(await verifyAccountPassword("new-member-password", a)).toBe(true);
    expect(await verifyAccountPassword("wrong-password", a)).toBe(false);
    expect(await verifyAccountPassword("x", "broken")).toBe(false);
  });
  it("keeps owner sessions compatible and member sessions separate", async () => {
    const id = "private-user:11111111-1111-4111-8111-111111111111";
    const member = await createPrivateSession(id);
    const owner = await createPrivateSession();
    expect(await readPrivateSession("seif_private_session=" + member)).toBe(id);
    expect(await readPrivateSession("seif_private_session=" + member, "Bearer stale-oauth-token")).toBe(id);
    expect(await readPrivateSession("seif_private_session=" + owner)).toBe(privateOwnerOpenId);
    expect(await readPrivateSession("seif_private_session=" + member.slice(0, -5) + "wrong")).toBeNull();
  });
  it("uses the current member identity even if an old owner OAuth cookie exists", async () => {
    const id = "private-user:11111111-1111-4111-8111-111111111111";
    vi.mocked(getUserByOpenId).mockResolvedValue({ id: 2, openId: id, email: "member@example.test", role: "user" } as any);
    const token = await createPrivateSession(id);
    const ctx = await createContext({ req: { headers: { cookie: "seif_private_session=" + token } }, res: {} } as any);
    expect(ctx.user?.id).toBe(2);
    expect(ctx.user?.role).toBe("user");
    expect(getUserByOpenId).toHaveBeenCalledWith(id);
  });
  it("does not allow a regular account to create another account", async () => {
    const caller = appRouter.createCaller({ user: { id: 2, role: "user" }, req: {}, res: {} } as any);
    await expect(caller.accounts.create({ email: "other@example.test", password: "strong-password-123", name: "Other" }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
  });
  it("does not let a regular account import Seif's lesson sources", async () => {
    const caller = appRouter.createCaller({ user: { id: 2, role: "user", openId: "private-user:11111111-1111-4111-8111-111111111111" }, req: {}, res: {} } as any);
    await expect(caller.lessonSources.seedDefaults()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
