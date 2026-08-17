import { describe, expect, it } from "vitest";
import { applyAction, getLegalMoves } from "../src/index.js";
import { goti, mustRoll, mustSelect, newGame, place, unwrap } from "./helpers.js";

describe("pass-through vs capture destination", () => {
  it("does not capture a single opponent merely passed through", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 3 });
    state = place(state, "yellow-0", { kind: "track", index: 5 });
    state = mustSelect(mustRoll(state, 4), "red-0");
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 7 });
    expect(goti(state, "yellow-0").position).toEqual({ kind: "track", index: 5 });
  });

  it("emits GOTI_ENTERED_BOARD when leaving the yard", () => {
    const result = applyAction(mustRoll(newGame(), 6), { type: "SELECT_GOTI", gotiId: "red-0" });
    const state = unwrap(result);
    expect(result.ok && result.events.some((event) => event.type === "GOTI_ENTERED_BOARD")).toBe(true);
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 0 });
  });

  it("getLegalMoves returns every choosable goti and never applies them", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    state = mustRoll(state, 6);
    const moves = getLegalMoves(state, 6);
    expect(moves.map((move) => move.gotiId).sort()).toEqual(["red-0", "red-1", "red-2", "red-3"]);
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 0 });
    expect(goti(state, "red-1").position.kind).toBe("yard");
  });
});
