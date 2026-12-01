import { describe, expect, it } from "vitest";
import { getDb, withDatabase } from "./db";

describe("offline write transaction", () => {
  it("keeps existing nested database helpers inside the same outer transaction", async () => {
    const transaction = { marker: "outer" };
    const result = await withDatabase(transaction, async () => {
      const db = await getDb();
      expect(db).toBeTruthy();
      return db!.transaction(async nested => {
        expect(nested).toBe(transaction);
        expect(await getDb()).toBe(db);
        return "saved";
      });
    });
    expect(result).toBe("saved");
    expect(await getDb()).toBeNull();
  });
});
