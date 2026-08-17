import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(full));
    } else if (full.endsWith(".ts")) {
      files.push(full);
    }
  }
  return files;
}

describe("engine isolation", () => {
  it("does not import React, Next.js, Socket.IO, or browser-only APIs", () => {
    const srcRoot = join(dirname(fileURLToPath(import.meta.url)), "../src");
    for (const file of walk(srcRoot)) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(/from ["']react["']/);
      expect(source).not.toMatch(/from ["']next/);
      expect(source).not.toMatch(/socket\.io/i);
      expect(source).not.toMatch(/document\.|window\.|localStorage/);
    }
  });

  it("production engine source has no COMMIT_ROLL action", () => {
    const srcRoot = join(dirname(fileURLToPath(import.meta.url)), "../src");
    for (const file of walk(srcRoot)) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toContain("COMMIT_ROLL");
    }
  });

  it("browser client entry does not import Node crypto or the dice module", () => {
    const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/client.ts"), "utf8");
    expect(source).not.toContain("node:crypto");
    expect(source).not.toContain("./dice/");
    expect(source).not.toContain("applyAction");
    expect(source).not.toContain("applyAuthoritativeRoll");
  });
});
