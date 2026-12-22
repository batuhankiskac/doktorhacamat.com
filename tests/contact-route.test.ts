// BH-03: the public counter endpoint bounds what it reads.
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const recordContactEvent = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/contact-stats-server", () => ({ recordContactEvent }));

import { POST } from "@/app/api/olcum/route";

const headers = { origin: "https://doktorhacamat.com", "user-agent": "Mozilla/5.0" };
const post = (body: BodyInit | null) =>
  POST(
    new NextRequest("https://doktorhacamat.com/api/olcum", {
      method: "POST",
      headers,
      body,
      duplex: "half",
    } as ConstructorParameters<typeof NextRequest>[1]),
  );

beforeEach(() => vi.clearAllMocks());

describe("POST /api/olcum", () => {
  it("records a valid event", async () => {
    const event = { event: "phone", source: "direct", path: "/iletisim" };
    expect((await post(JSON.stringify(event))).status).toBe(204);
    expect(recordContactEvent).toHaveBeenCalledWith(event);
  });

  it("accepts a page view and the entry page of a click, and still the old payload", async () => {
    const view = { event: "view", source: "direct", path: "/makaleler/a" };
    await post(JSON.stringify(view));
    expect(recordContactEvent).toHaveBeenLastCalledWith(view);
    const click = { event: "phone", source: "organic", path: "/iletisim", entry: "/makaleler/a" };
    await post(JSON.stringify(click));
    expect(recordContactEvent).toHaveBeenLastCalledWith(click);
    const old = { event: "landing", source: "organic", path: "/" };
    await post(JSON.stringify(old));
    expect(recordContactEvent).toHaveBeenLastCalledWith(old);
  });

  it("BH-03 stops reading once the byte limit is passed", async () => {
    let pulled = 0;
    const body = new ReadableStream({
      pull(controller) {
        pulled += 1;
        if (pulled > 200) controller.close();
        else controller.enqueue(new Uint8Array(1024).fill(32));
      },
    });
    expect((await post(body)).status).toBe(204);
    expect(pulled).toBeLessThan(10);
    expect(recordContactEvent).not.toHaveBeenCalled();
  });

  it("BH-03 measures bytes, not characters", async () => {
    const path = `/${"ş".repeat(190)}`;
    const event = { event: "phone", source: "direct", path, pad: "ş".repeat(400) };
    await post(JSON.stringify(event));
    expect(recordContactEvent).not.toHaveBeenCalled();
  });

  it("ignores an empty body", async () => {
    expect((await post(null)).status).toBe(204);
    expect(recordContactEvent).not.toHaveBeenCalled();
  });
});
