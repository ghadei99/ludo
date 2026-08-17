import { describe, expect, it } from "vitest";
import { applyAction } from "../src/index.js";
import { commitRollForTests } from "../src/testing.js";
import { mustRoll, newGame, place } from "./helpers.js";

describe("phases and invalid actions", () => {
  it("cannot roll while waiting for goti selection", () => {
    const state = mustRoll(newGame(), 6);
    expect(state.phase).toBe("MOVE_SELECTION");
    const again = applyAction(state, { type: "ROLL_DICE" });
    expect(again.ok).toBe(false);
    if (!again.ok) {
      expect(again.error.code).toBe("WRONG_PHASE");
    }
  });

  it("cannot select a goti when it is not your turn", () => {
    const state = mustRoll(newGame(), 6);
    const result = applyAction(state, { type: "SELECT_GOTI", gotiId: "yellow-0" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("NOT_YOUR_GOTI");
    }
  });

  it("cannot select an illegal goti", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    state = mustRoll(state, 3);
    const result = applyAction(state, { type: "SELECT_GOTI", gotiId: "red-1" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("ILLEGAL_GOTI");
    }
  });

  it("cannot select a goti while waiting for a roll", () => {
    const result = applyAction(newGame(), { type: "SELECT_GOTI", gotiId: "red-0" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("WRONG_PHASE");
    }
  });

  it("rejects dice faces outside 1–6 in the test-only commit helper", () => {
    const zero = commitRollForTests(newGame(), 0);
    const seven = commitRollForTests(newGame(), 7);
    expect(zero.ok).toBe(false);
    expect(seven.ok).toBe(false);
  });

  it("rejects COMMIT_ROLL on the public applyAction API", () => {
    const result = applyAction(newGame(), { type: "COMMIT_ROLL", result: 6 } as never);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("UNSUPPORTED_ACTION");
    }
  });
});
