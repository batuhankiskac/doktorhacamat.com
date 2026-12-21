// BH-21: deleting an article must not move the public address of another one.
import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ docs: new Map<string, Record<string, unknown>>() }));

vi.mock("server-only", () => ({}));
vi.mock("firebase-admin/firestore", () => ({
  FieldValue: { serverTimestamp: () => "SERVER_TS" },
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock("@/lib/uploads", () => ({ uploadImage: vi.fn(), deleteImage: vi.fn() }));
vi.mock("@/lib/firebase-admin", () => {
  const snapshot = (id: string) => ({
    id,
    ref: { id },
    exists: store.docs.has(id),
    data: () => store.docs.get(id),
  });
  const query = { all: true };
  const db = {
    collection: () => ({ doc: (id: string) => ({ id }), select: () => query, ...query }),
    runTransaction: async (work: (tx: unknown) => unknown) => {
      const writes: (() => void)[] = [];
      const result = await work({
        get: async (target: { id?: string }) => {
          if (writes.length) throw new Error("Firestore transactions read before they write");
          return target.id
            ? snapshot(target.id)
            : { docs: [...store.docs.keys()].map(snapshot) };
        },
        update: (ref: { id: string }, data: object) =>
          writes.push(() => store.docs.set(ref.id, { ...store.docs.get(ref.id), ...data })),
        delete: (ref: { id: string }) => writes.push(() => store.docs.delete(ref.id)),
      });
      writes.forEach((write) => write());
      return result;
    },
  };
  return { getAdminDb: () => db };
});

import { isPublic } from "@/lib/article-status";
import { deleteContent } from "@/lib/content-admin";
import { articleCollection } from "@/lib/content-collections";
import { toArticleSummary } from "@/lib/normalize";
import { assignSlugs, slugsToKeep } from "@/lib/slug";

const day = (n: number) => new Date(Date.UTC(2026, 0, n));

function publicSlugs(): Record<string, string> {
  const articles = [...store.docs]
    .map(([id, data]) => toArticleSummary(id, data))
    .filter((article) => isPublic(article, new Date()));
  return Object.fromEntries(assignSlugs(articles));
}

beforeEach(() => store.docs.clear());

describe("BH-21 addresses after a delete", () => {
  it("keeps the numbered addresses when the first article is deleted", async () => {
    store.docs.set("a", { title: "Bel ağrısı", createdAt: day(1) });
    store.docs.set("b", { title: "Bel ağrısı", createdAt: day(2) });
    store.docs.set("c", { title: "Bel ağrısı", slug: "bel-agrisi", createdAt: day(3) });
    store.docs.set("other", { title: "Diz", createdAt: day(4) });
    expect(publicSlugs()).toEqual({ a: "bel-agrisi", b: "bel-agrisi-2", c: "bel-agrisi-3", other: "diz" });

    expect(await deleteContent(articleCollection, "a")).toEqual({});

    expect(publicSlugs()).toEqual({ b: "bel-agrisi-2", c: "bel-agrisi-3", other: "diz" });
    expect(store.docs.get("other")).not.toHaveProperty("slug");
  });

  it("keeps an address whose number makes it longer than a title slug", async () => {
    const title = "a".repeat(80);
    store.docs.set("a", { title, createdAt: day(1) });
    store.docs.set("b", { title, createdAt: day(2) });
    await deleteContent(articleCollection, "a");
    expect(publicSlugs()).toEqual({ b: `${title}-2` });
  });

  it("leaves other articles alone when an unpublished article is deleted", async () => {
    store.docs.set("a", { title: "Bel", status: "pending", createdAt: day(1) });
    store.docs.set("b", { title: "Bel", createdAt: day(2) });
    await deleteContent(articleCollection, "a");
    expect(store.docs.get("b")).toEqual({ title: "Bel", createdAt: day(2) });
  });

  it("does not start accepting a long stored slug that only ends in a year", () => {
    const slug = `${"a".repeat(70)}-derleme-2026`;
    const article = { id: "a", title: "Bel", slug, createdAt: day(1).toISOString() };
    expect(assignSlugs([article]).get("a")).toBe("bel");
  });

  it("holds for every order of titles that look like numbered addresses", () => {
    const titles = ["x", "x", "x 2", "x 2", "x 2 2"];
    const orders = (rest: string[]): string[][] =>
      rest.length === 0
        ? [[]]
        : rest.flatMap((title, i) =>
            orders(rest.filter((_, j) => j !== i)).map((tail) => [title, ...tail]),
          );
    for (const order of orders(titles)) {
      const articles = order.map((title, i) => ({
        id: `d${i}`,
        title,
        slug: null as string | null,
        createdAt: day(i + 1).toISOString(),
      }));
      const before = assignSlugs(articles);
      for (const { id: removed } of articles) {
        const keep = slugsToKeep(articles, removed);
        const after = assignSlugs(
          articles
            .filter(({ id }) => id !== removed)
            .map((article) => ({ ...article, slug: keep.get(article.id) ?? null })),
        );
        for (const [id, slug] of after) expect(slug, order.join()).toBe(before.get(id));
      }
    }
  });
});
