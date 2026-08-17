import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { applyAction, applyAuthoritativeRoll, createGame, rollD6 } from "../src/index.js";
import type { GameState } from "../src/index.js";
import { unwrap } from "./helpers.js";

const diceSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../src/dice/rollD6.ts"),
  "utf8",
);

function finishRed(state: GameState): GameState {
  return {
    ...state,
    gotis: state.gotis.map((goti) =>
      goti.color === "red" ? { ...goti, position: { kind: "finished" as const, color: "red" } } : goti,
    ),
  };
}

describe("dice fairness", () => {
  it("rollD6 takes zero arguments", () => {
    expect(rollD6.length).toBe(0);
  });

  it("applyAuthoritativeRoll only takes game state", () => {
    expect(applyAuthoritativeRoll.length).toBe(1);
  });

  it("dice module has no game-state inputs or rubber-banding terms", () => {
    expect(diceSource).not.toMatch(/player|goti|winner|streak|turnNumber|board|score|comeback|engagement/i);
    expect(diceSource).toContain("randomInt(1, 7)");
    expect(diceSource).not.toContain("Math.random");
  });

  it("identity, board occupancy, and winning state are not passed into rollD6", () => {
    const empty = createGame({ playerCount: 2, gameId: "fair-empty" });
    const winning = finishRed(createGame({ playerCount: 2, gameId: "fair-win" }));
    const four = createGame({ playerCount: 4, gameId: "fair-four" });
    for (const state of [empty, winning, four]) {
      const result = unwrap(applyAction(state, { type: "ROLL_DICE" }));
      const rolled = applyAction(state, { type: "ROLL_DICE" });
      expect(rolled.ok).toBe(true);
      if (rolled.ok) {
        const event = rolled.events.find((item) => item.type === "DICE_ROLLED");
        expect(event?.type === "DICE_ROLLED" && event.result >= 1 && event.result <= 6).toBe(true);
      }
      expect(["WAITING_FOR_ROLL", "MOVE_SELECTION"]).toContain(result.phase);
    }
  });
});
