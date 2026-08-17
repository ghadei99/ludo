import { describe, expect, it } from "vitest";
import { capturableGotiIdsAt, isProtectedGroup } from "../src/index.js";
import { goti, mustRoll, mustSelect, newGame, place } from "./helpers.js";

describe("safe squares", () => {
  it("does not capture an opponent on a start/star safe square", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 4 });
    state = place(state, "yellow-0", { kind: "track", index: 8 });
    state = mustRoll(state, 4);
    state = mustSelect(state, "red-0");
    expect(goti(state, "yellow-0").position).toEqual({ kind: "track", index: 8 });
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 8 });
  });
});

describe("groups / blocks", () => {
  it("two same-color gotis form a protected group", () => {
    let state = place(newGame(), "yellow-0", { kind: "track", index: 5 });
    state = place(state, "yellow-1", { kind: "track", index: 5 });
    expect(isProtectedGroup(state, { kind: "track", index: 5 }, "yellow")).toBe(true);
    expect(capturableGotiIdsAt(state, { kind: "track", index: 5 }, "red")).toEqual([]);
  });

  it("three same-color gotis form a protected group", () => {
    let state = place(newGame(), "yellow-0", { kind: "track", index: 5 });
    state = place(state, "yellow-1", { kind: "track", index: 5 });
    state = place(state, "yellow-2", { kind: "track", index: 5 });
    expect(isProtectedGroup(state, { kind: "track", index: 5 }, "yellow")).toBe(true);
  });

  it("an opponent may pass through a group without cutting it", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 3 });
    state = place(state, "yellow-0", { kind: "track", index: 5 });
    state = place(state, "yellow-1", { kind: "track", index: 5 });
    state = mustRoll(state, 4);
    state = mustSelect(state, "red-0");
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 7 });
    expect(goti(state, "yellow-0").position).toEqual({ kind: "track", index: 5 });
    expect(goti(state, "yellow-1").position).toEqual({ kind: "track", index: 5 });
  });

  it("an opponent cannot capture a group by landing on it", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 1 });
    state = place(state, "yellow-0", { kind: "track", index: 5 });
    state = place(state, "yellow-1", { kind: "track", index: 5 });
    expect(capturableGotiIdsAt(state, { kind: "track", index: 5 }, "red")).toEqual([]);
    state = mustRoll(state, 4);
    expect(state.legalGotiIds).not.toContain("red-0");
  });

  it("an opponent may not land on or occupy a protected group", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 1 });
    state = place(state, "yellow-0", { kind: "track", index: 5 });
    state = place(state, "yellow-1", { kind: "track", index: 5 });
    state = mustRoll(state, 4);
    expect(state.phase).toBe("WAITING_FOR_ROLL");
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 1 });
    expect(goti(state, "yellow-0").position).toEqual({ kind: "track", index: 5 });
    expect(goti(state, "yellow-1").position).toEqual({ kind: "track", index: 5 });
  });

  it("a friendly goti may join the group", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 1 });
    state = place(state, "red-1", { kind: "track", index: 5 });
    state = place(state, "red-2", { kind: "track", index: 5 });
    state = mustRoll(state, 4);
    expect(state.legalGotiIds).toContain("red-0");
    state = mustSelect(state, "red-0");
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 5 });
    expect(isProtectedGroup(state, { kind: "track", index: 5 }, "red")).toBe(true);
  });
});

describe("single goti capture", () => {
  it("captures a single opponent on a non-safe square and returns them to HOME", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 1 });
    state = place(state, "yellow-0", { kind: "track", index: 5 });
    state = mustRoll(state, 4);
    const before = state;
    state = mustSelect(before, "red-0");
    expect(goti(state, "yellow-0").position).toEqual({ kind: "yard", color: "yellow", slot: 0 });
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 5 });
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.phase).toBe("WAITING_FOR_ROLL");
  });

  it("capture grants an extra turn", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 1 });
    state = place(state, "yellow-0", { kind: "track", index: 5 });
    state = mustRoll(state, 4);
    const result = mustSelect(state, "red-0");
    expect(result.phase).toBe("WAITING_FOR_ROLL");
    expect(result.currentPlayerIndex).toBe(0);
  });
});
