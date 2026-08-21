import { describe, expect, it } from "vitest";
import { applyAction, createGame } from "../src/index.js";
import { goti, mustRoll, mustSelect, newGame, place, unwrap } from "./helpers.js";

describe("turns", () => {
  it("advances to the next player after a non-6 with no extra turn", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    state = mustRoll(state, 2);
    state = mustSelect(state, "red-0");
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.players[1]?.color).toBe("yellow");
    expect(state.turnNumber).toBe(2);
  });

  it("grants an extra turn after a valid 6", () => {
    const state = mustSelect(mustRoll(newGame(), 6), "red-0");
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.phase).toBe("WAITING_FOR_ROLL");
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 0 });
  });

  it("grants an extra turn after capture", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 1 });
    state = place(state, "yellow-0", { kind: "track", index: 5 });
    const result = applyAction(mustRoll(state, 4), { type: "SELECT_GOTI", gotiId: "red-0" });
    const next = unwrap(result);
    expect(result.ok && result.events.some((event) => event.type === "EXTRA_TURN_GRANTED")).toBe(true);
    expect(next.currentPlayerIndex).toBe(0);
  });

  it("keeps the same player's turn after the third six and resolves on roll four", () => {
    let state = mustSelect(mustRoll(newGame(), 6), "red-0");
    state = mustSelect(mustRoll(state, 6), "red-0");
    const third = mustRoll(state, 6);
    expect(third.currentPlayerIndex).toBe(0);
    expect(third.phase).toBe("MOVE_SELECTION");
    expect(third.consecutiveSixCount).toBe(3);
    state = mustSelect(third, "red-0");
    const fourth = mustRoll(state, 2);
    expect(fourth.currentPlayerIndex).toBe(1);
    expect(fourth.consecutiveSixCount).toBe(0);
  });

  it("uses clockwise order for 3 and 4 players", () => {
    let three = place(createGame({ playerCount: 3, gameId: "p3" }), "red-0", { kind: "track", index: 0 });
    three = mustSelect(mustRoll(three, 1), "red-0");
    expect(three.players[three.currentPlayerIndex]?.color).toBe("green");

    let four = place(createGame({ playerCount: 4, gameId: "p4" }), "red-0", { kind: "track", index: 0 });
    four = mustSelect(mustRoll(four, 1), "red-0");
    expect(four.players[four.currentPlayerIndex]?.color).toBe("green");
  });
});
