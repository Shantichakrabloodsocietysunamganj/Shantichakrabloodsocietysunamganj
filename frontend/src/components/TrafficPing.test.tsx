// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ path: "/donors" }));
vi.mock("next/navigation", () => ({ usePathname: () => mock.path }));

import { cleanup, render } from "@testing-library/react";
import TrafficPing from "./TrafficPing";

const flush = async (ms = 1000) => {
  await new Promise((r) => setTimeout(r, ms));
};

function spyFetch() {
  const calls: string[] = [];
  const fn = vi.fn((url: string) => {
    calls.push(url);
    return Promise.resolve(new Response(null, { status: 204 }));
  });
  vi.stubGlobal("fetch", fn);
  return { fn, calls };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  mock.path = "/donors";
});

describe("TrafficPing", () => {
  it("counts a public page view without cookies", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { fn } = spyFetch();
    render(<TrafficPing />);
    await flush();
    expect(fn).toHaveBeenCalledOnce();
    const [, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ path: "/donors" }));
    // কুকি বা শনাক্তকারী কখনো পাঠানো হয় না
    expect(init.credentials).toBe("omit");
  });

  it("ignores the admin, dashboard and auth areas", async () => {
    vi.stubEnv("NODE_ENV", "production");
    for (const path of ["/admin", "/admin/blog", "/dashboard/donors", "/login", "/invite/x"]) {
      mock.path = path;
      const { fn } = spyFetch();
      const { unmount } = render(<TrafficPing />);
      // বাদ দেওয়া পথে কোনো টাইমারই বসে না — অপেক্ষার দরকার নেই
      expect(fn, path).not.toHaveBeenCalled();
      unmount();
      cleanup();
    }
  });

  it("respects Do Not Track", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { fn } = spyFetch();
    Object.defineProperty(window.navigator, "doNotTrack", {
      configurable: true,
      get: () => "1",
    });
    render(<TrafficPing />);
    await flush();
    expect(fn).not.toHaveBeenCalled();
  });

  it("stays silent outside production builds", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const { fn } = spyFetch();
    render(<TrafficPing />);
    await flush();
    expect(fn).not.toHaveBeenCalled();
  });
});
