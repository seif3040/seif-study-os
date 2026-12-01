import { expect, it } from "vitest";
import { appRouter } from "./routers";
import { offlineActions } from "../shared/offlineActions";

it("only queues actions that exist in the app router", () => {
  const record = appRouter._def.record as Record<string, Record<string, unknown>>;
  for (const path of offlineActions) {
    const [section, action] = path.split(".");
    expect(record[section]?.[action], path).toBeTruthy();
  }
});
