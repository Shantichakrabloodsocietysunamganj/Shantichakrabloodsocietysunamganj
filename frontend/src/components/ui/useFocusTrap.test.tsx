import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * useFocusTrap-এর আচরণ — আসল ফাইল, নকল React।
 *
 * ব্রাউজার (Playwright) নেই, jsdom-ও ইনস্টল করা নেই। কিন্তু হুকটা React ছাড়া
 * কিছু বোঝে না — শুধু `useEffect` আর `useRef`। তাই সোর্সটা পড়ে ওই দুইটা
 * হুকের ডাককে ছোট ফাংশনে বদলে দেওয়া হয়, আর DOM-এর জায়গায় একটা হালকা নকল
 * বসানো হয়। **ফাইলের ভেতরের কোড হুবহু চলходит** — কপি নয়, তাই হুক বদলালে
 * এই টেস্টও সত্যি কথা বলবে।
 */

const SRC = join(process.cwd(), "src/components/ui/useFocusTrap.ts");

// ---------------------------------------------------------------------------
// নকল DOM
// ---------------------------------------------------------------------------
const listeners: Array<{ type: string; handler: (e: Event) => void }> = [];

class FakeElement {
  id = "";
  offsetParent: unknown = {};
  focus = vi.fn();
  constructor(private panel?: FakePanel) {}
  contains(other: unknown) {
    return Boolean(this.panel && this.panel.items.includes(other as FakeElement));
  }
  querySelectorAll() {
    return this.panel ? this.panel.items.filter((el) => el.offsetParent !== null) : [];
  }
}

type FakePanel = { items: FakeElement[] };

function makePanel(ids: string[]) {
  const panel: FakePanel = { items: [] };
  const elements = ids.map((id) => {
    const el = new FakeElement(panel);
    el.id = id;
    panel.items.push(el);
    return el;
  });
  const container = new FakeElement(panel);
  container.id = "panel";
  return { elements, container };
}

let activeElement: FakeElement | null = null;
const fakeDocument = {
  get activeElement() {
    return activeElement;
  },
  addEventListener: (type: string, handler: (e: Event) => void) => {
    listeners.push({ type, handler });
  },
  removeEventListener: () => {},
  dispatchEvent: (event: Event) => {
    for (const l of listeners) if (l.type === "keydown") l.handler(event);
    return true;
  },
};

// ---------------------------------------------------------------------------
// নকল React — useEffect সাথে সাথে চালায়, useRef সাধারণ বাক্স
// ---------------------------------------------------------------------------
let cleanup = () => {};
let slotRefs: Array<{ current: unknown }> = [];
let slotCursor = 0;
// React re-runs an effect only when its dependency array changes. The fake
// mirrors that: remember the last deps and skip when they are shallow-equal.
let lastDeps: unknown[] | null = null;
const fakeReact = {
  useEffect: (fn: () => void | (() => void), deps?: unknown[]) => {
    const prev = lastDeps;
    if (deps && prev && deps.length === prev.length && deps.every((d, i) => d === prev[i])) {
      return; // same deps → React would not re-run it
    }
    lastDeps = deps ?? null;
    // React runs the previous effect's cleanup before re-running it. The
    // cleanup that matters when the dialog CLOSES is the one it returns.
    if (typeof cleanup === "function") cleanup();
    const done = fn();
    if (typeof done === "function") cleanup = done;
  },
  /**
   * Refs persist across renders of one component instance, in order. Each
   * `run()` is a fresh render, so the slots are provided by the harness and
   * reset between tests (`slotRefs`). This is what lets the hook's `escapeRef`
   * pick up a new onEscape without re-running the effect.
   */
  useRef: (initial: unknown) => {
    const index = slotCursor++;
    if (!slotRefs[index]) slotRefs[index] = { current: initial };
    return slotRefs[index];
  },
};

function loadHook() {
  // TypeScript নিজেই টাইপ মুছে JS বানায়, তাই ফাইলের কোড অক্ষত থাকে
  const js = ts.transpileModule(readFileSync(SRC, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} as Record<string, unknown> };
  new Function("require", "module", "exports", js)(
    (name: string) => (name === "react" ? fakeReact : {}),
    mod,
    mod.exports,
  );
  return mod.exports.useFocusTrap as (o: unknown) => void;
}

const useFocusTrap = await loadHook();

function run(
  panel: ReturnType<typeof makePanel>,
  opts: { active?: boolean; onEscape?: () => void; initial?: FakeElement } = {},
) {
  globalThis.document = fakeDocument as unknown as Document;
  globalThis.HTMLElement = FakeElement as unknown as typeof HTMLElement;
  slotCursor = 0; // refs are re-read from the top on every render
  // the hook is loaded at runtime from the real file; this helper plays the
  // part of a component body, so the rule does not apply here
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useFocusTrap({
    active: opts.active ?? true,
    onEscape: opts.onEscape ?? (() => {}),
    containerRef: { current: panel.container },
    initialFocus: opts.initial ? { current: opts.initial } : undefined,
  });
}

type KeyEvent = { key: string; shiftKey: boolean; prevented: boolean; preventDefault: () => void };
function press(key: string, shiftKey = false): KeyEvent {
  const event: KeyEvent = {
    key,
    shiftKey,
    prevented: false,
    preventDefault() {
      this.prevented = true;
    },
  };
  // same object is dispatched and returned, so `prevented` is observable
  fakeDocument.dispatchEvent(event as unknown as Event);
  return event;
}

afterEach(() => {
  cleanup();
  cleanup = () => {};
  lastDeps = null;
  slotRefs = [];
  slotCursor = 0;
  listeners.length = 0;
  activeElement = null;
});

describe("useFocusTrap", () => {
  it("does nothing while the dialog is closed", () => {
    const panel = makePanel(["a"]);
    run(panel, { active: false });
    expect(listeners).toHaveLength(0);
    expect(panel.elements[0].focus).not.toHaveBeenCalled();
  });

  it("focuses the requested element on open", () => {
    const panel = makePanel(["search", "close"]);
    run(panel, { initial: panel.elements[0] });
    expect(panel.elements[0].focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("falls back to the first focusable child", () => {
    const panel = makePanel(["first", "second"]);
    run(panel);
    expect(panel.elements[0].focus).toHaveBeenCalled();
    expect(panel.elements[1].focus).not.toHaveBeenCalled();
  });

  it("wraps Tab from the last item to the first", () => {
    const panel = makePanel(["first", "last"]);
    run(panel);
    activeElement = panel.elements[1];
    const e = press("Tab");
    expect(e.prevented).toBe(true);
    expect(panel.elements[0].focus).toHaveBeenCalledWith();
  });

  it("wraps Shift+Tab from the first item to the last", () => {
    const panel = makePanel(["first", "last"]);
    run(panel);
    activeElement = panel.elements[0];
    const e = press("Tab", true);
    expect(e.prevented).toBe(true);
    expect(panel.elements[1].focus).toHaveBeenCalled();
  });

  it("pulls focus back in if it escaped the dialog", () => {
    const panel = makePanel(["first", "last"]);
    run(panel);
    const escaped = new FakeElement();
    activeElement = escaped; // e.g. the page behind the dialog
    const e = press("Tab");
    expect(e.prevented).toBe(true);
    expect(panel.elements[0].focus).toHaveBeenCalled();
  });

  it("closes on Escape and returns focus to where it was", () => {
    const panel = makePanel(["first"]);
    const onEscape = vi.fn();
    const opener = new FakeElement();
    activeElement = opener;
    run(panel, { onEscape });
    const e = press("Escape");
    expect(onEscape).toHaveBeenCalled();
    expect(e.prevented).toBe(true);
    // the caller closes the dialog → active becomes false on the next render
    run(panel, { onEscape, active: false });
    expect(opener.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("skips hidden elements when choosing the first target", () => {
    const panel = makePanel(["hidden", "visible"]);
    panel.elements[0].offsetParent = null;
    run(panel);
    expect(panel.elements[1].focus).toHaveBeenCalled();
  });

  it("does not steal focus again when the parent re-renders", () => {
    // ConfirmDialog passes onClose={() => settle(false)} — a new function every
    // render. If that were a dependency, the effect would re-run and yank focus
    // back to the first field while the user is typing.
    const panel = makePanel(["first", "second"]);
    const firstOnClose = () => {};
    run(panel, { onEscape: firstOnClose });
    expect(panel.elements[0].focus).toHaveBeenCalledTimes(1);

    // user has moved on to the second field
    activeElement = panel.elements[1];
    const secondOnClose = () => {}; // a fresh inline closure, same behaviour
    run(panel, { onEscape: secondOnClose });

    expect(panel.elements[0].focus).toHaveBeenCalledTimes(1); // no re-focus
    expect(listeners.filter((l) => l.type === "keydown")).toHaveLength(1);
  });

  it("still closes with the latest onEscape after a re-render", () => {
    const panel = makePanel(["first"]);
    const visited: string[] = [];
    run(panel, { onEscape: () => visited.push("old") });
    run(panel, { onEscape: () => visited.push("new") });
    press("Escape");
    expect(visited).toEqual(["new"]);
  });

  it("leaves arrow keys alone (gallery uses them)", () => {
    const panel = makePanel(["only"]);
    run(panel);
    const e = press("ArrowRight");
    expect(e.prevented).toBe(false);
  });
});
