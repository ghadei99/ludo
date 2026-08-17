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
    } else if (full.endsWith(".ts") || full.endsWith(".tsx")) {
      files.push(full);
    }
  }
  return files;
}

describe("browser engine boundary", () => {
  it("does not import the server package barrel that re-exports dice", () => {
    const srcRoot = join(dirname(fileURLToPath(import.meta.url)), "../src");
    for (const file of walk(srcRoot)) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(/from ["']@natural-ludo\/game-engine["']/);
      expect(source).not.toContain("node:crypto");
      expect(source).not.toMatch(/\brollD6\b/);
    }
  });
});
