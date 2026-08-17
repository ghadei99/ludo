import { describe, expect, it } from "vitest";
import { createRuleset, createGame } from "../src/index.js";
import { goti, mustRoll, mustSelect, newGame, place } from "./helpers.js";

function enterWithSix(state = newGame()) {
  let next = mustRoll(state, 6);
  next = mustSelect(next, "red-0");
  return next;
}

describe("three consecutive sixes", () => {
  it("6 → 6 → 6 voids the third six, does not move, and ends the turn", () => {
    let state = enterWithSix();
    expect(state.currentPlayerIndex).toBe(0);
    state = mustRoll(state, 6);
    const afterSecond = mustSelect(state, "red-0");
    expect(goti(afterSecond, "red-0").position).toEqual({ kind: "track", index: 6 });
    const third = mustRoll(afterSecond, 6);
    expect(third.consecutiveSixCount).toBe(0);
    expect(goti(third, "red-0").position).toEqual({ kind: "track", index: 6 });
    expect(third.currentPlayerIndex).toBe(1);
    expect(third.phase).toBe("WAITING_FOR_ROLL");
  });

  it("6 → 6 → non-6 does not void; the non-6 is a normal move", () => {
    let state = enterWithSix();
    state = mustRoll(state, 6);
    state = mustSelect(state, "red-0");
    state = mustRoll(state, 3);
    state = mustSelect(state, "red-0");
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 9 });
    expect(state.currentPlayerIndex).toBe(1);
  });

  it("non-6 → 6 → 6 does not treat the later sixes as a third-six void", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    state = mustRoll(state, 2);
    state = mustSelect(state, "red-0");
    expect(state.currentPlayerIndex).toBe(1);
    state = mustRoll(state, 5);
    expect(state.currentPlayerIndex).toBe(0);
    state = mustRoll(state, 6);
    state = mustSelect(state, "red-0");
    state = mustRoll(state, 6);
    expect(state.phase).toBe("MOVE_SELECTION");
    expect(state.consecutiveSixCount).toBe(2);
  });

  it("does not count non-consecutive sixes across turns", () => {
    let state = enterWithSix();
    state = mustRoll(state, 4);
    state = mustSelect(state, "red-0");
    expect(state.currentPlayerIndex).toBe(1);
    state = mustRoll(state, 3);
    expect(state.currentPlayerIndex).toBe(0);
    state = mustRoll(state, 6);
    expect(state.consecutiveSixCount).toBe(1);
    expect(state.phase).toBe("MOVE_SELECTION");
  });

  it("third six overrides extra-turn-on-six", () => {
    let state = enterWithSix();
    state = mustRoll(state, 6);
    state = mustSelect(state, "red-0");
    const third = mustRoll(state, 6);
    expect(third.currentPlayerIndex).toBe(1);
  });

  it("capture extra turn still stacks with sixes until the third six voids", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    state = place(state, "yellow-0", { kind: "track", index: 6 });
    state = mustRoll(state, 6);
    state = mustSelect(state, "red-0");
    expect(goti(state, "yellow-0").position.kind).toBe("yard");
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.consecutiveSixCount).toBe(1);
    state = mustRoll(state, 6);
    state = mustSelect(state, "red-1");
    const third = mustRoll(state, 6);
    expect(third.currentPlayerIndex).toBe(1);
  });

  it("can disable the third-six void via ruleset", () => {
    const state = createGame({
      playerCount: 2,
      gameId: "no-void",
      ruleset: createRuleset({ thirdConsecutiveSixVoidsTurn: false }),
    });
    let next = mustRoll(state, 6);
    next = mustSelect(next, "red-0");
    next = mustRoll(next, 6);
    next = mustSelect(next, "red-0");
    next = mustRoll(next, 6);
    expect(next.phase).toBe("MOVE_SELECTION");
    expect(next.currentPlayerIndex).toBe(0);
  });
});
