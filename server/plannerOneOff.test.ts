import { describe, expect, it } from "vitest";
import { overlapsPlannerSlot, slotOccurs, type PlannerSlot } from "../shared/studyPlanner";

const oneOff: PlannerSlot = { id: "once", title: "حصة", weekday: 2, onlyDay: "2026-12-01", start: "16:00", end: "17:00" };
describe("one-off class scheduling", () => {
  it("appears on its exact date without repeating the following week", () => {
    expect(slotOccurs(oneOff, "2026-12-01")).toBe(true);
    expect(slotOccurs(oneOff, "2026-12-08")).toBe(false);
    expect(slotOccurs(oneOff, "2026-11-24")).toBe(false);
  });
  it("keeps the original weekly class but cancels a postponed occurrence", () => {
    const weekly = { ...oneOff, id: "weekly", onlyDay: undefined, dateOverrides: { "2026-12-01": false } };
    expect(slotOccurs(weekly, "2026-12-01")).toBe(false);
    expect(slotOccurs(weekly, "2026-12-08")).toBe(true);
  });
  it("allows same clock time on different one-off dates", () => {
    const other = { ...oneOff, id: "other", onlyDay: "2026-12-08" };
    expect(overlapsPlannerSlot(oneOff, [other])).toBe(false);
    expect(overlapsPlannerSlot(other, [oneOff])).toBe(false);
    expect(overlapsPlannerSlot(oneOff, [{ ...other, onlyDay: "2026-12-01" }])).toBe(true);
  });
});