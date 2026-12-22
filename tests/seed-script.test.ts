import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Runs a copy of the script in a temporary folder, with no credentials and
// --dry-run, so it can never reach a real project.
let dir = "";

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "seed-"));
  mkdirSync(path.join(dir, "seed"));
  cpSync("scripts", path.join(dir, "scripts"), { recursive: true });
  symlinkSync(path.resolve("node_modules"), path.join(dir, "node_modules"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function dryRun(content: unknown): string {
  writeFileSync(path.join(dir, "seed/content.json"), JSON.stringify(content));
  try {
    return execFileSync(
      process.execPath,
      [path.join(dir, "scripts/seed-content.mjs"), "--dry-run"],
      { env: { NODE_ENV: "test" }, encoding: "utf8", stdio: "pipe" },
    );
  } catch (error) {
    return `failed: ${(error as { stderr: string }).stderr}`;
  }
}

const video = (id: string, url: string) => ({ videos: [{ id, title: "Video", url }] });

describe("BH-19: seed script", () => {
  it("rejects a video id that is too long instead of cutting it", () => {
    expect(dryRun(video("a", "https://youtu.be/abcdefghijkLMN"))).toMatch(/^failed: videos\/a/);
    expect(dryRun(video("a", "https://youtu.be/abcdefghijk?t=5"))).toContain("yazılacak: videos/a");
    expect(dryRun(video("a", "https://www.youtube.com/watch?v=abcdefghijk&t=5"))).toContain(
      "yazılacak: videos/a",
    );
  });

  it("rejects two records with the same id", () => {
    const { videos } = video("a", "https://youtu.be/abcdefghijk");
    expect(dryRun({ videos: [...videos, ...videos] })).toMatch(/^failed: videos\/a/);
    expect(dryRun({ videos, articles: [{ id: "a", title: "t", summary: "s", content: "c" }] })).toContain(
      "2 belge incelendi",
    );
  });
});
