import { describe, expect, it } from "vitest";
import { createRuleset, createGame } from "../src/index.js";
import { goti, mustRoll, mustSelect, newGame, place, roll } from "./helpers.js";

function enterWithSix(state = newGame()) {
  let next = mustRoll(state, 6);
  next = mustSelect(next, "red-0");
  return next;
}

describe("three consecutive sixes", () => {
  it("6 → 6 → 6 remains pending and waits for the fourth roll", () => {
    let state = enterWithSix();
    expect(state.currentPlayerIndex).toBe(0);
    state = mustRoll(state, 6);
    const afterSecond = mustSelect(state, "red-0");
    expect(goti(afterSecond, "red-0").position).toEqual({ kind: "track", index: 6 });
    const third = mustSelect(mustRoll(afterSecond, 6), "red-0");
    expect(third.consecutiveSixCount).toBe(3);
    expect(goti(third, "red-0").position).toEqual({ kind: "track", index: 12 });
    expect(third.currentPlayerIndex).toBe(0);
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

  it("third six remains pending until the following roll", () => {
    let state = enterWithSix();
    state = mustRoll(state, 6);
    state = mustSelect(state, "red-0");
    const third = mustRoll(state, 6);
    expect(third.currentPlayerIndex).toBe(0);
    expect(third.consecutiveSixCount).toBe(3);
    expect(third.phase).toBe("MOVE_SELECTION");
  });

  it("restores a capture only when the roll after the third six is not six", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    state = place(state, "yellow-0", { kind: "track", index: 6 });
    state = mustRoll(state, 6);
    state = mustSelect(state, "red-0");
    expect(goti(state, "yellow-0").position.kind).toBe("yard");
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.consecutiveSixCount).toBe(1);
    state = mustRoll(state, 6);
    state = mustSelect(state, "red-1");
    state = mustSelect(mustRoll(state, 6), "red-0");
    expect(goti(state, "yellow-0").position.kind).toBe("yard");
    const fourth = mustRoll(state, 2);
    expect(goti(fourth, "red-0").position).toEqual({ kind: "track", index: 0 });
    expect(goti(fourth, "red-1").position).toEqual({ kind: "yard", color: "red", slot: 1 });
    expect(goti(fourth, "yellow-0").position).toEqual({ kind: "track", index: 6 });
    expect(fourth.currentPlayerIndex).toBe(0);
  });

  it("restores moves made by different gotis during the cancelled streak", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    state = mustRoll(state, 6);
    state = mustSelect(state, "red-0");
    state = mustRoll(state, 6);
    state = mustSelect(state, "red-1");
    state = mustSelect(mustRoll(state, 6), "red-0");
    state = mustRoll(state, 2);

    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 0 });
    expect(goti(state, "red-1").position).toEqual({ kind: "yard", color: "red", slot: 1 });
    expect(state.currentPlayerIndex).toBe(0);
  });

  it("keeps a sixth six pending and cancels only when the seventh roll is not six", () => {
    const initial = place(newGame(), "red-0", { kind: "track", index: 0 });
    const state = {
      ...initial,
      consecutiveSixCount: 5,
      sixStreakStartGotis: structuredClone(initial.gotis),
    };
    let result = mustSelect(mustRoll(state, 6), "red-0");

    expect(result.consecutiveSixCount).toBe(6);
    expect(goti(result, "red-0").position).toEqual({ kind: "track", index: 6 });
    result = mustRoll(result, 2);
    expect(result.consecutiveSixCount).toBe(0);
    expect(goti(result, "red-0").position).toEqual({ kind: "track", index: 0 });
    expect(result.currentPlayerIndex).toBe(0);
  });

  it("counts fourth and fifth sixes when the sixth roll is another number", () => {
    let state = enterWithSix();
    state = mustSelect(mustRoll(state, 6), "red-0");
    state = mustSelect(mustRoll(state, 6), "red-0");
    state = mustSelect(mustRoll(state, 6), "red-0");
    state = mustSelect(mustRoll(state, 6), "red-0");
    state = mustSelect(mustRoll(state, 4), "red-0");

    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 28 });
    expect(state.currentPlayerIndex).toBe(1);
  });

  it("keeps six sixes pending and cancels them when roll seven is another number", () => {
    let state = enterWithSix();
    state = mustSelect(mustRoll(state, 6), "red-0");
    state = mustSelect(mustRoll(state, 6), "red-0");
    state = mustSelect(mustRoll(state, 6), "red-0");
    state = mustSelect(mustRoll(state, 6), "red-0");
    state = mustSelect(mustRoll(state, 6), "red-0");
    expect(state.consecutiveSixCount).toBe(6);
    state = mustRoll(state, 2);

    expect(goti(state, "red-0").position).toEqual({ kind: "yard", color: "red", slot: 0 });
    expect(state.consecutiveSixCount).toBe(0);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.phase).toBe("WAITING_FOR_ROLL");
  });

  it.each([4, 5, 7, 8, 10, 11])(
    "%i consecutive sixes keeps every move when the following roll is not six",
    (sixCount) => {
      let state = place(newGame(), "red-0", { kind: "track", index: 0 });
      for (let index = 0; index < sixCount; index += 1) {
        state = mustRoll(state, 6);
        if (state.phase === "MOVE_SELECTION") {
          state = mustSelect(state, `red-${index % 4}`);
        }
      }

      const redZeroRolls = Math.ceil(sixCount / 4);
      const redZeroIndex = redZeroRolls * 6;
      expect(goti(state, "red-0").position).toEqual({ kind: "track", index: redZeroIndex });
      state = mustSelect(mustRoll(state, 2), "red-0");
      expect(goti(state, "red-0").position).toEqual({ kind: "track", index: redZeroIndex + 2 });
      expect(state.currentPlayerIndex).toBe(1);
    },
  );

  it.each([3, 6, 9, 12])(
    "%i consecutive sixes stays pending, then cancels when the following roll is not six",
    (sixCount) => {
      let state = place(newGame(), "red-0", { kind: "track", index: 0 });
      for (let index = 0; index < sixCount; index += 1) {
        state = mustRoll(state, 6);
        if (state.phase === "MOVE_SELECTION") {
          state = mustSelect(state, `red-${index % 4}`);
        }
      }

      expect(state.consecutiveSixCount).toBe(sixCount);
      const redZeroRolls = Math.ceil(sixCount / 4);
      expect(goti(state, "red-0").position).toEqual({ kind: "track", index: redZeroRolls * 6 });
      state = mustSelect(mustRoll(state, 2), "red-0");
      expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 2 });
      expect(state.currentPlayerIndex).toBe(1);
    },
  );

  it("can disable completed-six-group cancellation via ruleset", () => {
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
    next = mustSelect(next, "red-0");
    const following = roll(next, 2);
    expect(following.ok).toBe(true);
    if (!following.ok) return;
    expect(following.events.some((event) => event.type === "THIRD_SIX_VOIDED")).toBe(false);
    next = mustSelect(following.state, "red-0");
    expect(goti(next, "red-0").position).toEqual({ kind: "track", index: 14 });
  });
});
