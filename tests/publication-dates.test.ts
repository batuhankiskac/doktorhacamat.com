// BH-09, BH-10: dates sent to search engines for scheduled articles.
import { describe, expect, it, vi } from "vitest";

const getArticles = vi.hoisted(() => vi.fn());
vi.mock("@/lib/content", () => ({ getArticles, getVideos: async () => [] }));

import sitemap from "@/app/sitemap";
import { effectiveModifiedAt } from "@/lib/article-status";
import { articleSchema } from "@/lib/schema";

const createdAt = "2026-12-01T08:00:00.000Z";
const approved = "2026-12-05T12:00:00.000Z";
const publishAt = "2026-12-10T07:00:00.000Z";
const edited = "2026-12-12T09:00:00.000Z";

type Node = Record<string, unknown>;
const nodes = (updatedAt: string | null, publishedAt: string | null) =>
  articleSchema({
    path: "/makaleler/a",
    title: "A",
    description: "A",
    createdAt,
    updatedAt,
    publishedAt,
  })["@graph"] as Node[];

describe("BH-09 modification date of a scheduled article", () => {
  it("is never earlier than its publication", () => {
    expect(effectiveModifiedAt({ createdAt, updatedAt: approved, publishAt })).toBe(publishAt);
    expect(effectiveModifiedAt({ createdAt, updatedAt: edited, publishAt })).toBe(edited);
    expect(effectiveModifiedAt({ createdAt, updatedAt: approved, publishAt: null })).toBe(approved);
    expect(effectiveModifiedAt({ createdAt, updatedAt: null, publishAt })).toBe(publishAt);
    expect(effectiveModifiedAt({ createdAt: null, updatedAt: null })).toBeNull();
  });

  it("holds in the JSON-LD article node", () => {
    expect(nodes(approved, publishAt)[1]).toMatchObject({
      datePublished: publishAt,
      dateModified: publishAt,
    });
    expect(nodes(edited, publishAt)[1]).toMatchObject({ dateModified: edited });
  });

  it("holds in the sitemap", async () => {
    getArticles.mockResolvedValue([
      { id: "a", slug: "a", title: "A", createdAt, updatedAt: approved, publishAt },
    ]);
    const entry = (await sitemap()).find((item) => item.url.endsWith("/makaleler/a"));
    expect(entry?.lastModified).toBe(publishAt);
  });
});

describe("BH-10 lastReviewed", () => {
  it("is the Istanbul calendar day", () => {
    // 01:30 on 13 December in Istanbul.
    expect(nodes("2026-12-12T22:30:00.000Z", null)[0]).toMatchObject({
      lastReviewed: "2026-12-13",
    });
  });
});
