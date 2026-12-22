// The daily statistics document holds real pages only and stays small.
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ set: vi.fn(), getArticles: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { increment: (n: number) => n } }));
vi.mock("@/lib/firebase-admin", () => ({
  getAdminDb: () => ({ collection: () => ({ doc: () => ({ set: mocks.set }) }) }),
}));
vi.mock("@/lib/content", () => ({
  getArticles: mocks.getArticles,
  articlePath: ({ slug }: { slug: string }) => `/makaleler/${slug}`,
}));

import { SERVICES, servicePath } from "@/data/services";
import { faydalar } from "@/lib/faydalar";
import { recordContactEvent } from "@/lib/contact-stats-server";

const record = async (payload: Parameters<typeof recordContactEvent>[0], at = "2026-12-22T12:00:00Z") => {
  await recordContactEvent(payload, new Date(at));
  return mocks.set.mock.lastCall![0];
};
const viewKey = async (path: string) =>
  decodeURIComponent(Object.keys((await record({ event: "view", source: "direct", path })).views)[0]);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getArticles.mockResolvedValue([{ id: "1", slug: "makale" }]);
});

it("counts real pages one by one and everything else together", async () => {
  const real = [
    "/", "/iletisim", "/faydalar", "/makaleler/makale",
    servicePath(SERVICES[0].slug), `/faydalar/${faydalar[0].id}`,
  ];
  for (const path of real) expect(await viewKey(path)).toBe(path);
  expect(await viewKey("/iletisim/")).toBe("/iletisim");
  for (const path of ["/makaleler/yok", "/abc", "/hizmetler/yok"]) {
    expect(await viewKey(path)).toBe("/diğer");
  }
});

it("a view has no visit totals and no campaign", async () => {
  expect(
    await record({ event: "view", source: "ads", campaign: "24339297304", path: "/hakkinda" }),
  ).toEqual({ date: "2026-12-22", views: { [encodeURIComponent("/diğer")]: 1 } });
});

it("stores the entry page of a visit with its source and the Istanbul hour", async () => {
  const data = await record(
    { event: "landing", source: "organic", path: "/makaleler/makale" },
    "2026-12-22T21:30:00Z",
  );
  expect(data.entries).toEqual({ "%2Fmakaleler%2Fmakale": { organic: 1 } });
  expect(data.hours).toEqual({ "00": { landing: 1 } });
});

it("credits a click to the entry page and bounds unknown ones", async () => {
  const data = await record({
    event: "phone", source: "organic", path: "/iletisim", entry: "/makaleler/makale",
  });
  expect(data.entries).toEqual({ "%2Fmakaleler%2Fmakale": { phone: 1 } });
  const other = await record({ event: "phone", source: "ads", path: "/x", entry: "/uydurma" });
  expect(Object.keys(other.entries)).toEqual([encodeURIComponent("/diğer")]);
  expect(Object.keys(other.pages)).toEqual([encodeURIComponent("/diğer")]);
});

it("an old click without an entry page is still counted", async () => {
  const data = await record({ event: "whatsapp", source: "ads", path: "/iletisim" });
  expect(data.totals).toEqual({ "ads.whatsapp": 1 });
  expect(data).not.toHaveProperty("entries");
});

it("still counts when the article list cannot be read", async () => {
  mocks.getArticles.mockRejectedValue(new Error("down"));
  expect(await viewKey("/hakkinda")).toBe("/diğer");
  expect(await viewKey("/iletisim")).toBe("/iletisim");
});
