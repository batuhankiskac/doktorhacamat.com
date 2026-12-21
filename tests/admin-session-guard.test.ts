// BH-01..BH-03: every admin entry point checks the session itself.
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAdminSession: vi.fn(),
  requireAdmin: vi.fn(),
  read: vi.fn(async () => []),
  write: vi.fn(async () => ({})),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  redirect: vi.fn(),
  useRouter: vi.fn(),
  usePathname: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({
  getAdminSession: mocks.getAdminSession,
  requireAdmin: mocks.requireAdmin,
}));
vi.mock("@/lib/content-admin-read", () => ({
  listAllArticles: mocks.read,
  listPendingArticles: mocks.read,
  listScheduledArticles: mocks.read,
  getArticleForAdmin: mocks.read,
  countPending: mocks.read,
}));
vi.mock("@/lib/content", () => ({ getVideos: mocks.read }));
vi.mock("@/lib/contact-stats-server", () => ({ readContactSummary: mocks.read }));
vi.mock("@/lib/article-approval", () => ({
  approveArticle: mocks.write,
  rejectArticle: mocks.write,
  unscheduleArticle: mocks.write,
}));
vi.mock("@/lib/content-admin", () => ({
  saveContent: mocks.write,
  deleteContent: mocks.write,
}));

import * as actions from "@/app/admin/actions";
import { proxy } from "@/proxy";

const adminDir = join(__dirname, "..", "src", "app", "admin");
const pages = readdirSync(adminDir, { recursive: true, encoding: "utf8" })
  .filter((file) => /(^|[\\/])page\.tsx$/.test(file))
  .map((file) => join(adminDir, file));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getAdminSession.mockResolvedValue(null);
  mocks.requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));
});

describe("BH-01 admin pages", () => {
  it("finds the admin pages", () => {
    expect(pages.length).toBeGreaterThanOrEqual(9);
  });

  it.each(pages.map((file) => [relative(adminDir, file), file]))(
    "%s refuses to render and reads nothing without a session",
    async (_name, file) => {
      const { default: Page } = await import(file);
      const params = Promise.resolve({ id: "doc-1" });

      await expect((async () => Page({ params }))()).rejects.toThrow(
        "NEXT_REDIRECT:/login",
      );
      expect(mocks.read).not.toHaveBeenCalled();
    },
  );
});

describe("BH-02 expired session while saving", () => {
  const form = new FormData();
  const calls: Record<string, () => Promise<{ error?: string }>> = {
    createArticle: () => actions.createArticle({}, form),
    updateArticle: () => actions.updateArticle("doc-1", {}, form),
    deleteArticle: () => actions.deleteArticle("doc-1"),
    createVideo: () => actions.createVideo({}, form),
    deleteVideo: () => actions.deleteVideo("doc-1"),
    approveArticleAction: () => actions.approveArticleAction({}, form),
    rejectArticleAction: () => actions.rejectArticleAction({}, form),
    unscheduleArticleAction: () => actions.unscheduleArticleAction({}, form),
  };

  it("covers every exported action", () => {
    expect(Object.keys(calls).sort()).toEqual(Object.keys(actions).sort());
  });

  it.each(Object.entries(calls))(
    "%s returns a form error and writes nothing",
    async (_name, call) => {
      await expect(call()).resolves.toEqual({
        error: expect.stringContaining("Oturumunuz"),
      });
      expect(mocks.write).not.toHaveBeenCalled();
    },
  );

  it("the proxy lets a server action through so the form can show the error", () => {
    const request = (init: ConstructorParameters<typeof NextRequest>[1]) =>
      proxy(new NextRequest("https://x.test/admin/makaleler/ekle", init));

    const action = request({ method: "POST", headers: { "next-action": "abc" } });
    expect(action.headers.get("location")).toBeNull();
    for (const init of [
      {},
      { method: "POST" },
      { headers: { "next-action": "abc" } },
    ]) {
      expect(request(init).headers.get("location")).toBe("https://x.test/login");
    }
  });
});
