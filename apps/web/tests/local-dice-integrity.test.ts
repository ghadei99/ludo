import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { applyGeneratedRoll, createGame } from "@natural-ludo/game-engine/client";
import { rollLocalD6 } from "../src/local/rollLocalD6";

const root = dirname(fileURLToPath(import.meta.url));

function read(relative: string): string {
  return readFileSync(join(root, relative), "utf8");
}

describe("local dice independence", () => {
  it("exposes a zero-argument roller that only uses Web Crypto", () => {
    expect(rollLocalD6.length).toBe(0);
    const source = read("../src/local/rollLocalD6.ts");
    expect(source).toContain("export function rollLocalD6()");
    expect(source).toContain("crypto.getRandomValues");
    expect(source).not.toContain("Math.random");
    expect(source).not.toMatch(/function rollLocalD6\([^)]+\)/);
  });

  it("does not mention game-state, luck, or outcome steering in the roller", () => {
    const source = read("../src/local/rollLocalD6.ts");
    expect(source).not.toMatch(
      /player|goti|winner|streak|capture|home|pity|lucky|unlucky|behind|ahead|history|legal|finish|score|comeback|balance|exciting/i,
    );
  });

  it("generates the face first, then applies it unchanged", () => {
    const hook = read("../src/local/useLocalGame.ts");
    expect(hook).toContain("const face = rollLocalD6();");
    expect(hook).toContain("applyGeneratedRoll(game, face)");
    const rollBlock = hook.slice(hook.indexOf("const roll ="), hook.indexOf("const move ="));
    expect(rollBlock.indexOf("rollLocalD6()")).toBeLessThan(rollBlock.indexOf("applyGeneratedRoll"));
    expect(rollBlock).not.toContain("history");
    expect(rollBlock).not.toContain("legalGoti");
    expect(rollBlock).not.toContain("Math.random");
    expect(rollBlock).not.toMatch(/rollLocalD6\([^)]+\)/);
  });

  it("never retries or replaces a generated face from play presentation code", () => {
    const play = [
      read("../src/play/PhysicalDice.tsx"),
      read("../src/play/useServerDice.ts"),
      read("../src/play/diceFaces.ts"),
      read("../src/play/PlayTable.tsx"),
    ].join("\n");
    expect(play).not.toContain("Math.random");
    expect(play).not.toMatch(/while\s*\(.*face/);
    expect(play).not.toMatch(/pity|lucky|desired|retry roll|choose.*face/i);
    expect(play).toContain("DICE_ROLLED");
    expect(play).toContain("setFace(rolled.result)");
  });

  it("applies an already-known face as-is through the engine", () => {
    const start = createGame({ playerCount: 2, gameId: "integrity-apply" });
    for (const face of [1, 2, 3, 4, 5, 6] as const) {
      const applied = applyGeneratedRoll(start, face);
      expect(applied.ok).toBe(true);
      if (!applied.ok) {
        continue;
      }
      const rolled = applied.events.find((event) => event.type === "DICE_ROLLED");
      expect(rolled?.type === "DICE_ROLLED" && rolled.result).toBe(face);
    }
  });
});
