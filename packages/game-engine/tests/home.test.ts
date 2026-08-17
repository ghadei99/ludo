import { describe, expect, it } from "vitest";
import { getLegalGotiIds } from "../src/index.js";
import { mustRoll, newGame, place } from "./helpers.js";

describe("entering from HOME/YARD", () => {
  it("cannot enter without a 6", () => {
    const state = mustRoll(newGame(), 5);
    expect(state.phase).toBe("WAITING_FOR_ROLL");
    expect(state.currentPlayerIndex).toBe(1);
    expect(getLegalGotiIds(newGame(), 5)).toEqual([]);
  });

  it("can enter with a 6", () => {
    const state = mustRoll(newGame(), 6);
    expect(state.phase).toBe("MOVE_SELECTION");
    expect(state.legalGotiIds).toEqual(["red-0", "red-1", "red-2", "red-3"]);
  });

  it("a 6 can choose between entering a yard goti and moving one already on the track", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    state = mustRoll(state, 6);
    expect(state.legalGotiIds).toContain("red-0");
    expect(state.legalGotiIds).toContain("red-1");
    expect(state.legalGotiIds).toHaveLength(4);
  });
});
