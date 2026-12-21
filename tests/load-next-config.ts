import type { NextConfig } from "next";

// Hostinger replaces next.config during its build, and `next build` type-checks
// the tests. A static import then fails there ("no default export") and breaks
// the deployment, so the path is hidden from the type checker.
const CONFIG_PATH: string = "../next.config";

export async function loadNextConfig(): Promise<NextConfig> {
  return (await import(/* @vite-ignore */ CONFIG_PATH)).default;
}
