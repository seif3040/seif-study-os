// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.innerHTML = ""; });
it("opens and closes the PDF workspace without replacing the playing video", async () => {
  document.body.innerHTML = "<video id='lesson'></video>";
  const player = document.getElementById("lesson");
  vi.stubGlobal("chrome", { runtime: { getURL: (path: string) => "chrome-extension://test/" + path } });
  const native = Element.prototype.attachShadow;
  vi.spyOn(Element.prototype, "attachShadow").mockImplementation(function(this: Element) {
    return native.call(this, { mode: "open" });
  });
  const script = readFileSync("extension/workspace.js", "utf8");
  new Function(script)();
  const host = document.getElementById("seif-study-pdf-workspace")!;
  expect(host).not.toBeNull();
  expect(document.documentElement.classList.contains("seif-pdf-layout")).toBe(true);
  expect(host.shadowRoot?.querySelector("iframe")?.src).toContain("pdf-workspace.html");
  expect(document.getElementById("lesson")).toBe(player);
  const buttons = host.shadowRoot!.querySelectorAll<HTMLButtonElement>("button");
  buttons[1].click();
  await Promise.resolve();
  expect(document.getElementById("seif-study-pdf-workspace")).toBeNull();
  expect(document.documentElement.classList.contains("seif-pdf-layout")).toBe(false);
  expect(document.getElementById("lesson")).toBe(player);
});