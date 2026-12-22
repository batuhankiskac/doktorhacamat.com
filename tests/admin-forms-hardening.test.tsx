// BH-04..BH-08: admin forms keep typed text; writes report the real outcome.
import { renderToStaticMarkup } from "react-dom/server";
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  storage: { bucket: vi.fn() },
  initializeApp: vi.fn((options: unknown) => options),
}));
vi.mock("server-only", () => ({}));
vi.mock("firebase-admin/app", () => ({
  applicationDefault: vi.fn(),
  cert: vi.fn((value: unknown) => value),
  getApp: vi.fn(),
  getApps: () => [],
  initializeApp: mocks.initializeApp,
}));
vi.mock("firebase-admin/auth", () => ({ getAuth: vi.fn() }));
vi.mock("firebase-admin/firestore", () => ({ getFirestore: vi.fn() }));
vi.mock("firebase-admin/storage", () => ({ getStorage: () => mocks.storage }));

import VideoFields from "@/components/admin/VideoFields";
import { getAdminStorage } from "@/lib/firebase-admin";
import { ACTION_FAILED_MESSAGE, keepFormOnFailure } from "@/lib/form-action";
import { deleteImage } from "@/lib/uploads";
import { optionalLines, requiredText } from "@/lib/validation";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("FIREBASE_PROJECT_ID", "p");
  vi.stubEnv("FIREBASE_CLIENT_EMAIL", "a@example.test");
  vi.stubEnv("FIREBASE_PRIVATE_KEY", "key");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("BH-04 keepFormOnFailure", () => {
  const data = new FormData();

  it("turns a failed request into a form error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const action = keepFormOnFailure<{ error?: string }>(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(action({}, data)).resolves.toEqual({ error: ACTION_FAILED_MESSAGE });
  });

  it("passes results and redirects through", async () => {
    await expect(
      keepFormOnFailure<{ error?: string }>(async () => ({ error: "x" }))({}, data),
    ).resolves.toEqual({ error: "x" });
    await expect(
      keepFormOnFailure<{ error?: string }>(async () => redirect("/admin/makaleler"))({}, data),
    ).rejects.toThrow("NEXT_REDIRECT");
  });
});

describe("BH-05 CRLF from submitted textareas", () => {
  const form = (value: string) => {
    const data = new FormData();
    data.set("summary", value);
    return data;
  };

  it("counts a line break as one character, like maxLength does", () => {
    const typed = `${"a".repeat(298)}\n${"b".repeat(301)}`;
    expect(typed).toHaveLength(600);
    expect(requiredText(form(typed.replace(/\n/g, "\r\n")), "summary", 600)).toBe(typed);
  });

  it("stores plain line breaks", () => {
    expect(requiredText(form("a\r\n\r\nb\rc"), "summary", 600)).toBe("a\n\nb\nc");
    expect(optionalLines(form("a\r\nb\rc\nd"), "summary", 600)).toEqual(["a", "b", "c", "d"]);
  });
});

describe("BH-06 deleteImage", () => {
  it("never throws, because the record is already gone", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.storage.bucket.mockImplementation(() => {
      throw new Error("Bucket name not specified or invalid.");
    });
    await expect(deleteImage("https://x.test/a.webp", null)).resolves.toBeUndefined();
    expect(log).toHaveBeenCalled();
  });
});

describe("BH-07 empty env values", () => {
  it("falls back to the public value when the server value is empty", () => {
    vi.stubEnv("FIREBASE_PROJECT_ID", "");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "public-project");
    vi.stubEnv("FIREBASE_STORAGE_BUCKET", "");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET", "public-bucket");
    expect(getAdminStorage()).toBe(mocks.storage);
    expect(mocks.initializeApp).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: "public-project",
        storageBucket: "public-bucket",
      }),
    );
  });
});

describe("BH-08 VideoFields", () => {
  it("lets the browser submit an address without a scheme", () => {
    const html = renderToStaticMarkup(<VideoFields />);
    expect(html).toMatch(/<input[^>]*name="url"/);
    expect(html).not.toContain('type="url"');
  });
});
