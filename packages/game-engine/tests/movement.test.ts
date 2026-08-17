import { describe, expect, it } from "vitest";
import { buildMovePath, getLegalMoves, NATURAL_LUDO_INDIAN_V1 } from "../src/index.js";
import { createIndianFourArmBoard } from "../src/index.js";
import { goti, mustRoll, mustSelect, newGame, place } from "./helpers.js";

const board = createIndianFourArmBoard(2);
const rules = NATURAL_LUDO_INDIAN_V1;

describe("movement", () => {
  it("moves exactly N track steps", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    state = mustRoll(state, 4);
    state = mustSelect(state, "red-0");
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 4 });
  });

  it("returns a step-by-step path of length equal to the dice", () => {
    const path = buildMovePath({ kind: "track", index: 0 }, 4, "red", board, rules);
    expect(path).toEqual([
      { kind: "track", index: 1 },
      { kind: "track", index: 2 },
      { kind: "track", index: 3 },
      { kind: "track", index: 4 },
    ]);
  });

  it("rejects selecting a goti that cannot use this roll", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    state = mustRoll(state, 4);
    expect(state.legalGotiIds).toEqual(["red-0"]);
    expect(getLegalMoves(state, 4).every((move) => move.gotiId === "red-0")).toBe(true);
  });

  it("rejects overshooting the finish", () => {
    const almostHome = place(newGame(), "red-0", { kind: "homeColumn", color: "red", index: 3 });
    const path = buildMovePath({ kind: "homeColumn", color: "red", index: 3 }, 5, "red", board, rules);
    expect(path).toBeNull();
    const afterRoll = mustRoll(almostHome, 5);
    expect(afterRoll.legalGotiIds).not.toContain("red-0");
  });

  it("still allows other legal gotis when one would overshoot", () => {
    let state = place(newGame(), "red-0", { kind: "homeColumn", color: "red", index: 3 });
    state = place(state, "red-1", { kind: "track", index: 0 });
    state = mustRoll(state, 5);
    expect(state.legalGotiIds).toEqual(["red-1"]);
    expect(state.legalGotiIds).not.toContain("red-0");
  });

  it("does not auto-move when exactly one goti is legal", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    state = mustRoll(state, 3);
    expect(state.phase).toBe("MOVE_SELECTION");
    expect(state.legalGotiIds).toEqual(["red-0"]);
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 0 });
  });

  it("cannot move a finished goti", () => {
    const state = place(newGame(), "red-0", { kind: "finished", color: "red" });
    expect(getLegalMoves(state, 6).some((move) => move.gotiId === "red-0")).toBe(false);
  });

  it("moves correctly along the home column and can finish exactly", () => {
    let state = place(newGame(), "red-0", { kind: "homeColumn", color: "red", index: 3 });
    state = mustRoll(state, 2);
    state = mustSelect(state, "red-0");
    expect(goti(state, "red-0").position).toEqual({ kind: "finished", color: "red" });
  });

  it("enters the home column from the last track square", () => {
    const last = board.lastTrackIndex.red;
    expect(last).toBe(51);
    const path = buildMovePath({ kind: "track", index: 51 }, 1, "red", board, rules);
    expect(path).toEqual([{ kind: "homeColumn", color: "red", index: 0 }]);
  });
});
