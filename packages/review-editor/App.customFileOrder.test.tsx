import { afterAll, afterEach, describe, expect, mock, test } from "bun:test";
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { resetStorageBackend, setStorageBackend, type StorageBackend } from "@plannotator/ui/utils/storage";
import { configStore } from "@plannotator/ui/config";

mock.module("./workerPool", () => ({
  useIsWorkerPoolReadyOrDisabled: () => true,
  useWorkerPoolThemeSync: () => {},
}));

const hasDom = typeof document !== "undefined";
const appModule = hasDom ? await import("./App") : null;
const App = appModule?.default as typeof import("./App")["default"];
const originalFetch = globalThis.fetch;
const originalEventSource = globalThis.EventSource;
const originalMatchMedia = hasDom ? window.matchMedia : undefined;

const memory = new Map<string, string>();
const memoryBackend: StorageBackend = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, value) => void memory.set(k, value),
  removeItem: (k) => void memory.delete(k),
};

const file = (path: string) => [
  `diff --git a/${path} b/${path}`,
  "index 0000001..0000002 100644",
  `--- a/${path}`,
  `+++ b/${path}`,
  "@@ -1 +1 @@",
  "-a",
  "+b",
  "",
].join("\n");
// Code (nested folders) then Docs: the kind grouping the tree shows by default.
const PATCH = ["src/components/forms/Input.tsx", "src/components/forms/Select.tsx", "src/components/Button.tsx", "src/utils/math.ts", "docs/guide.md", "README.md"].map(file).join("");

class StubEventSource {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
  readonly CONNECTING = 0;
  readonly OPEN = 1;
  readonly CLOSED = 2;
  readyState = 1;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onopen: ((event: Event) => void) | null = null;
  addEventListener(): void {}
  removeEventListener(): void {}
  close(): void {}
}

function makeFetch(): typeof fetch {
  const impl = async (input: RequestInfo | URL) => {
    const rawUrl = input instanceof Request ? input.url : String(input);
    if (rawUrl.startsWith("https://")) return new Response(null, { status: 404 });
    const url = new URL(rawUrl, "http://localhost");
    if (url.pathname === "/api/diff") {
      return Response.json({
        rawPatch: PATCH,
        gitRef: "uncommitted",
        snapshotId: "snap-1",
        origin: "claude-code",
        diffType: "uncommitted",
        hideWhitespace: false,
        repoInfo: { display: "acme/payments-service", branch: "add-refund-flow" },
        gitContext: { vcsType: "git", defaultBranch: "main", currentBranch: "add-refund-flow", diffOptions: [{ id: "uncommitted", label: "Uncommitted" }] },
      });
    }
    if (url.pathname === "/api/diff/fresh") return Response.json({ fresh: true });
    if (url.pathname === "/api/ai/capabilities") return Response.json({ available: false, providers: [] });
    if (url.pathname === "/api/draft") return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({});
  };
  return impl as unknown as typeof fetch;
}

const media = (phone: boolean) => ((query: string) => ({
  matches: phone && query.includes("max-width: 639px"),
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => true,
})) as unknown as typeof window.matchMedia;

let root: Root | null = null;
let host: HTMLElement | null = null;

async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function waitFor(check: () => boolean, what: string): Promise<void> {
  for (let attempt = 0; attempt < 80 && !check(); attempt += 1) await settle();
  if (!check()) throw new Error(`timed out waiting for ${what}`);
}

async function mount(phone: boolean): Promise<void> {
  setStorageBackend(memoryBackend);
  for (const name of ["plannotator-announce-tui-herdr-seen", "plannotator-announce-inbox-seen", "plannotator-token-hover-announcement-seen", "plannotator-review-dest-spotlight-seen"]) memory.set(name, "1");
  memory.set("plannotator-plan-look-choice-resolved", "true");
  memory.set("plannotator-guide-intro-seen", "2");
  memory.set("plannotator-guide-hint-acked", "true");
  memory.set("plannotator-edit-mode-announcement-seen", "3");
  configStore.loadFromBackend();
  window.matchMedia = media(phone);
  globalThis.fetch = makeFetch();
  globalThis.EventSource = StubEventSource as unknown as typeof EventSource;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(<App />);
  });
  await waitFor(() => document.body.textContent?.includes("add-refund-flow") ?? false, "the review to load");
  await waitFor(() => !!tree()?.shadowRoot?.querySelector('[data-item-type="file"]'), "the tree");
  await settle();
}

const tree = () => document.querySelector<HTMLElement>("[data-changes-tree]");
const fileRow = (name: string) => [...(tree()?.shadowRoot?.querySelectorAll<HTMLElement>('[data-item-type="file"]') ?? [])].find((row) => row.dataset.itemPath?.endsWith(name));
const isOpen = (name: string) => fileRow(name)?.getAttribute("aria-selected") === "true";

async function openFile(name: string): Promise<void> {
  await act(async () => fileRow(name)?.click());
  await waitFor(() => isOpen(name), `${name} to open`);
  await settle();
}

afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
  host?.remove();
  host = null;
  globalThis.fetch = originalFetch;
  globalThis.EventSource = originalEventSource;
  if (hasDom && originalMatchMedia) window.matchMedia = originalMatchMedia;
  memory.clear();
  resetStorageBackend();
  if (hasDom) document.body.replaceChildren();
});

afterAll(() => resetStorageBackend());


/**
 * Fork (CUSTOM-NAVIGATION.md): Alt+→ / Alt+← open the next / previous file in the order the Changes tree draws them,
 * its kind groups included, and from a focused tree row too (Pierre never sees the key).
 */
const fileRows = () => [...(tree()?.shadowRoot?.querySelectorAll<HTMLElement>('[data-item-type="file"]') ?? [])];
const altArrow = (target: EventTarget, key: "ArrowRight" | "ArrowLeft") =>
  act(async () => void target.dispatchEvent(new KeyboardEvent("keydown", { key, code: key, altKey: true, bubbles: true, composed: true, cancelable: true })));
const focusedRow = () => tree()?.shadowRoot?.activeElement as HTMLElement | null | undefined;

describe.if(hasDom)("Alt+→ / Alt+← follow the tree's grouped order", () => {
  test("from the last Code file Alt+→ opens the first Docs file, and Alt+← comes back", async () => {
    await mount(false);
    expect(fileRows().map((row) => row.dataset.itemPath!.split(/[/\u2215]/).pop())).toEqual(["Input.tsx", "Select.tsx", "Button.tsx", "math.ts", "guide.md", "README.md"]);
    await openFile("math.ts");
    await act(async () => focusedRow()?.blur());
    await altArrow(document.body, "ArrowRight");
    await waitFor(() => isOpen("guide.md"), "guide.md to open");
    await altArrow(document.body, "ArrowLeft");
    await waitFor(() => isOpen("math.ts"), "math.ts to open again");
  });

  test("from a focused tree row Alt+→ / Alt+← open the next / previous file and move the row focus, never onto a group", async () => {
    await mount(false);
    await openFile("math.ts");
    await act(async () => fileRow("math.ts")!.focus());
    await altArrow(fileRow("math.ts")!, "ArrowRight");
    await waitFor(() => isOpen("guide.md"), "guide.md to open");
    await settle();
    expect(focusedRow()?.dataset.itemPath).toEndWith("guide.md");
    await altArrow(focusedRow()!, "ArrowRight");
    await waitFor(() => isOpen("README.md"), "README.md to open");
    await settle();
    expect(focusedRow()?.dataset.itemPath).toEndWith("README.md");
    // The last file: nothing opens, the focus stays.
    await altArrow(focusedRow()!, "ArrowRight");
    await settle();
    expect(isOpen("README.md")).toBe(true);
    expect(focusedRow()?.dataset.itemPath).toEndWith("README.md");
    await altArrow(focusedRow()!, "ArrowLeft");
    await waitFor(() => isOpen("guide.md"), "guide.md to open again");
    await settle();
    expect(focusedRow()?.dataset.itemPath).toEndWith("guide.md");
  });
});
