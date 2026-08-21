import { describe, expect, it } from "vitest";
import { buildMovePath, createIndianFourArmBoard, createGame, getLegalMoves, NATURAL_LUDO_INDIAN_V1, selectGoti } from "../src/index.js";
import type { Color, GameState } from "../src/index.js";
import { goti, mustRoll, mustSelect, newGame, place } from "./helpers.js";

const board = createIndianFourArmBoard(2);
const rules = NATURAL_LUDO_INDIAN_V1;
const FOUR_ARM_COLORS = ["red", "green", "yellow", "blue"] as const;

function setTurn(state: GameState, color: Color): GameState {
  const currentPlayerIndex = state.players.findIndex((player) => player.color === color);
  if (currentPlayerIndex < 0) {
    throw new Error(`Missing ${color}`);
  }
  return {
    ...state,
    currentPlayerIndex,
    phase: "WAITING_FOR_ROLL",
    currentDice: null,
    legalGotiIds: [],
    consecutiveSixCount: 0,
  };
}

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
    expect(last).toBe(50);
    const path = buildMovePath({ kind: "track", index: 50 }, 1, "red", board, rules);
    expect(path).toEqual([{ kind: "homeColumn", color: "red", index: 0 }]);
  });

  it("routes Red from track 49 into home on a 2 without landing on track 51", () => {
    let state = createGame({ playerCount: 4, gameId: "red-49-roll-2" });
    state = place(state, "red-0", { kind: "track", index: 49 });
    state = place(state, "yellow-0", { kind: "track", index: 51 });
    state = mustRoll(setTurn(state, "red"), 2);
    const result = selectGoti(state, "red-0");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(goti(result.state, "red-0").position).toEqual({ kind: "homeColumn", color: "red", index: 0 });
    expect(goti(result.state, "yellow-0").position).toEqual({ kind: "track", index: 51 });
    expect(result.events.some((event) => event.type === "GOTI_CAPTURED")).toBe(false);
  });

  it("safely routes a Lab-injected Red at track 51 home instead of wrapping to track 0", () => {
    let state = createGame({ playerCount: 4, gameId: "red-lab-51" });
    state = place(state, "red-0", { kind: "track", index: 51 });
    state = place(state, "yellow-0", { kind: "track", index: 0 });
    state = mustRoll(setTurn(state, "red"), 1);
    const result = selectGoti(state, "red-0");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(goti(result.state, "red-0").position).toEqual({ kind: "homeColumn", color: "red", index: 0 });
    expect(goti(result.state, "yellow-0").position).toEqual({ kind: "track", index: 0 });
    expect(result.events.some((event) => event.type === "GOTI_CAPTURED")).toBe(false);
  });

  it.each(FOUR_ARM_COLORS)("turns %s home before the next shared cell and cannot capture there", (color) => {
    const fourPlayerBoard = createIndianFourArmBoard(4);
    const opponent = FOUR_ARM_COLORS.find((candidate) => candidate !== color)!;
    const last = fourPlayerBoard.lastTrackIndex[color]!;
    const skippedSharedCell = (last + 1) % fourPlayerBoard.trackLength;
    let state = createGame({ playerCount: 4, gameId: `one-step-home-${color}` });
    state = place(state, `${color}-0`, { kind: "track", index: last });
    state = place(state, `${opponent}-0`, { kind: "track", index: skippedSharedCell });
    state = mustRoll(setTurn(state, color), 1);
    const result = selectGoti(state, `${color}-0`);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(goti(result.state, `${color}-0`).position).toEqual({ kind: "homeColumn", color, index: 0 });
    expect(goti(result.state, `${opponent}-0`).position).toEqual({ kind: "track", index: skippedSharedCell });
    expect(result.events.some((event) => event.type === "GOTI_CAPTURED")).toBe(false);
  });

  it.each(FOUR_ARM_COLORS)("routes %s across its home-entry boundary for multi-step rolls", (color) => {
    const fourPlayerBoard = createIndianFourArmBoard(4);
    const last = fourPlayerBoard.lastTrackIndex[color]!;
    expect(buildMovePath({ kind: "track", index: last }, 3, color, fourPlayerBoard, rules)).toEqual([
      { kind: "homeColumn", color, index: 0 },
      { kind: "homeColumn", color, index: 1 },
      { kind: "homeColumn", color, index: 2 },
    ]);
  });

  it.each(FOUR_ARM_COLORS)("finishes %s only on the exact roll and rejects overshoot", (color) => {
    const fourPlayerBoard = createIndianFourArmBoard(4);
    expect(buildMovePath({ kind: "homeColumn", color, index: 2 }, 3, color, fourPlayerBoard, rules)).toEqual([
      { kind: "homeColumn", color, index: 3 },
      { kind: "homeColumn", color, index: 4 },
      { kind: "finished", color },
    ]);
    expect(buildMovePath({ kind: "homeColumn", color, index: 2 }, 4, color, fourPlayerBoard, rules)).toBeNull();
  });

  it.each(FOUR_ARM_COLORS)("does not let %s capture beyond its home-entry cell", (color) => {
    const fourPlayerBoard = createIndianFourArmBoard(4);
    const opponent = FOUR_ARM_COLORS.find((candidate) => candidate !== color)!;
    const last = fourPlayerBoard.lastTrackIndex[color]!;
    const forbiddenTrackDestination = (last + 3) % fourPlayerBoard.trackLength;
    let state = createGame({ playerCount: 4, gameId: `home-entry-${color}` });
    state = place(state, `${color}-0`, { kind: "track", index: last });
    state = place(state, `${opponent}-0`, { kind: "track", index: forbiddenTrackDestination });
    state = mustSelect(mustRoll(setTurn(state, color), 3), `${color}-0`);
    expect(goti(state, `${color}-0`).position).toEqual({ kind: "homeColumn", color, index: 2 });
    expect(goti(state, `${opponent}-0`).position).toEqual({
      kind: "track",
      index: forbiddenTrackDestination,
    });
  });
});
