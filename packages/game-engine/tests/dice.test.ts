import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { applyAction, createGame, rollD6 } from "../src/index.js";
import { unwrap } from "./helpers.js";

const diceSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../src/dice/rollD6.ts"),
  "utf8",
);

describe("rollD6", () => {
  it("returns only 1–6 across a large sample", () => {
    const counts = new Map<number, number>();
    for (let i = 0; i < 6000; i += 1) {
      const face = rollD6();
      expect(face).toBeGreaterThanOrEqual(1);
      expect(face).toBeLessThanOrEqual(6);
      expect(face).not.toBe(0);
      expect(face).not.toBe(7);
      counts.set(face, (counts.get(face) ?? 0) + 1);
    }
    for (const face of [1, 2, 3, 4, 5, 6]) {
      expect(counts.get(face)).toBeGreaterThan(0);
    }
  });

  it("uses node:crypto randomInt and not Math.random", () => {
    expect(diceSource).toContain('from "node:crypto"');
    expect(diceSource).toContain("randomInt(1, 7)");
    expect(diceSource).not.toContain("Math.random");
    expect(diceSource).not.toMatch(/seed/i);
  });

  it("has no game-state parameters", () => {
    expect(rollD6.length).toBe(0);
    expect(diceSource).toContain("export function rollD6(): DiceFace");
    expect(diceSource).not.toContain("rollD6(gameState");
    expect(diceSource).not.toContain("rollD6(player");
    expect(diceSource).not.toContain("rollD6(streak");
    expect(diceSource).not.toContain("rollD6(position");
    expect(diceSource).not.toContain("rollD6(state");
    expect(diceSource).not.toContain("rollD6(context");
  });

  it("does not accept a client-supplied result on ROLL_DICE", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 80; i += 1) {
      const state = createGame({ playerCount: 2, gameId: `roll-${i}` });
      const result = applyAction(state, { type: "ROLL_DICE", result: 6 } as never);
      const next = unwrap(result);
      expect(next.currentDice === null || (next.currentDice >= 1 && next.currentDice <= 6)).toBe(true);
      const rolled = result.ok
        ? result.events.find((event) => event.type === "DICE_ROLLED")
        : undefined;
      if (rolled && rolled.type === "DICE_ROLLED") {
        seen.add(rolled.result);
      }
    }
    expect(seen.size).toBeGreaterThan(1);
    expect(seen.has(6) && seen.size === 1).toBe(false);
  });
});
