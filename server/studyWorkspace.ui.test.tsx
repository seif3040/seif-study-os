// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import StudyWorkspace from "../client/src/components/StudyWorkspace";

vi.mock("../client/src/components/StudyPdfPanel", () => ({ default: () => <div>PDF viewer</div> }));
vi.stubGlobal("React", React);
vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
afterEach(async () => { if (root) await act(async () => root.unmount()); host?.remove(); });

describe("study workspace", () => {
  it("keeps the video and tool contents mounted when switching tabs", async () => {
    host = document.createElement("div"); document.body.append(host); root = createRoot(host);
    await act(async () => root.render(<StudyWorkspace notes={<textarea defaultValue="ملاحظتي" />}><video data-study-video /></StudyWorkspace>));
    const video = host.querySelector("video");
    const tabs = host.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    await act(async () => tabs[1].click());
    expect(host.querySelector("#study-panel-notes")?.hasAttribute("hidden")).toBe(false);
    const textarea = host.querySelector("textarea")!;
    textarea.value = "ملاحظة جديدة";
    await act(async () => tabs[2].click());
    expect(host.querySelector("#study-panel-board")?.hasAttribute("hidden")).toBe(false);
    await act(async () => tabs[1].click());
    expect(host.querySelector("textarea")?.value).toBe("ملاحظة جديدة");
    expect(host.querySelector("video")).toBe(video);
    expect(host.querySelectorAll("canvas").length).toBe(1);
  });
});