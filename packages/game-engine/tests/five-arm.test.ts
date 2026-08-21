import { describe, expect, it } from "vitest";
import {
  applyAction,
  buildMovePath,
  capturableGotiIdsAt,
  collectInvariantViolations,
  createGame,
  createIndianFiveArmBoard,
  getLegalGotiIds,
  getLegalMoves,
  INDIAN_FIVE_ARM_HOME_COLUMN_LENGTH,
  INDIAN_FIVE_ARM_LAST_TRACK_INDEX,
  INDIAN_FIVE_ARM_SAFE_INDICES,
  INDIAN_FIVE_ARM_START_INDEX,
  INDIAN_FIVE_ARM_TRACK_LENGTH,
  isProtectedGroup,
  NATURAL_LUDO_INDIAN_V1,
  remainingStepsToFinish,
  stepForward,
} from "../src/index.js";
import type { Color, GameState, Position } from "../src/index.js";
import { goti, mustRoll, mustSelect, place, unwrap } from "./helpers.js";

const COLORS = ["blue", "red", "green", "yellow", "orange"] as const;
const board = createIndianFiveArmBoard();
const rules = NATURAL_LUDO_INDIAN_V1;

function five(): GameState {
  return createGame({ playerCount: 5, gameId: "five-arm" });
}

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

function walk(start: Position, color: Color, steps: number): Position[] {
  const path: Position[] = [];
  let current = start;
  for (let i = 0; i < steps; i += 1) {
    const next = stepForward(current, color, board);
    if (next === null) {
      throw new Error(`Path ended early for ${color} at step ${i}`);
    }
    path.push(next);
    current = next;
  }
  return path;
}

describe("5-player game creation", () => {
  it("creates a 5-player game with orange and twenty gotis", () => {
    const state = five();
    expect(state.players).toHaveLength(5);
    expect(state.players.map((player) => player.color)).toEqual([...COLORS]);
    expect(state.gotis).toHaveLength(20);
    expect(state.board.trackLength).toBe(65);
    expect(state.board.homeColumnLength).toBe(5);
    expect(collectInvariantViolations(state)).toEqual([]);
  });

  it("uses the supplied board's player order blue → red → green → yellow → orange", () => {
    let state = five();
    for (let index = 0; index < COLORS.length; index += 1) {
      const color = COLORS[index]!;
      const nextColor = COLORS[(index + 1) % COLORS.length]!;
      state = place(setTurn(state, color), `${color}-0`, { kind: "track", index: board.startIndex[color]! });
      state = mustSelect(mustRoll(state, 1), `${color}-0`);
      expect(state.players[state.currentPlayerIndex]?.color).toBe(nextColor);
    }
  });
});

describe("5-player geometry invariants", () => {
  it("gives every player four gotis, one start, and one home column", () => {
    const state = five();
    for (const color of COLORS) {
      expect(state.gotis.filter((item) => item.color === color)).toHaveLength(4);
      expect(state.board.startIndex[color]).toBe(INDIAN_FIVE_ARM_START_INDEX[color]);
      expect(state.board.lastTrackIndex[color]).toBe(INDIAN_FIVE_ARM_LAST_TRACK_INDEX[color]);
    }
  });

  it("keeps all starts, last-track cells, and home columns distinct", () => {
    const starts = COLORS.map((color) => board.startIndex[color]);
    const lasts = COLORS.map((color) => board.lastTrackIndex[color]);
    expect(new Set(starts).size).toBe(5);
    expect(new Set(lasts).size).toBe(5);
    expect(INDIAN_FIVE_ARM_TRACK_LENGTH).toBe(65);
    expect(INDIAN_FIVE_ARM_HOME_COLUMN_LENGTH).toBe(5);
    expect([...INDIAN_FIVE_ARM_SAFE_INDICES].sort((a, b) => a - b)).toEqual([
      0, 8, 13, 21, 26, 34, 39, 47, 52, 60,
    ]);
  });

  it("gives every colour the same remaining path length from start", () => {
    const lengths = COLORS.map((color) =>
      remainingStepsToFinish({ kind: "track", index: board.startIndex[color]! }, color, board),
    );
    expect(new Set(lengths).size).toBe(1);
    expect(lengths[0]).toBe(69);
  });

  it("never skips a track or home cell along any colour path", () => {
    for (const color of COLORS) {
      const start = { kind: "track" as const, index: board.startIndex[color]! };
      const path = walk(start, color, 69);
      expect(path.at(-1)).toEqual({ kind: "finished", color });
      for (let i = 0; i < 63; i += 1) {
        expect(path[i]?.kind).toBe("track");
        expect(path[i]).toEqual({
          kind: "track",
          index: (board.startIndex[color]! + i + 1) % 65,
        });
      }
      expect(path[63]).toEqual({ kind: "homeColumn", color, index: 0 });
      expect(path[64]).toEqual({ kind: "homeColumn", color, index: 1 });
      expect(path[65]).toEqual({ kind: "homeColumn", color, index: 2 });
      expect(path[66]).toEqual({ kind: "homeColumn", color, index: 3 });
      expect(path[67]).toEqual({ kind: "homeColumn", color, index: 4 });
      expect(path[68]).toEqual({ kind: "finished", color });
    }
  });

  it("maps colors to the supplied board's clockwise physical arm order", () => {
    const physicalOrder = ["yellow", "orange", "blue", "red", "green"] as const;
    for (let i = 0; i < physicalOrder.length; i += 1) {
      const color = physicalOrder[i]!;
      expect(board.startIndex[color]).toBe(i * 13);
      expect(board.lastTrackIndex[color]).toBe((i * 13 + 63) % 65);
    }
  });
});

describe("5-player paths", () => {
  it.each(COLORS)("%s enters from the yard on 6 onto their start", (color) => {
    const state = mustRoll(setTurn(five(), color), 6);
    expect(state.legalGotiIds).toEqual([`${color}-0`, `${color}-1`, `${color}-2`, `${color}-3`]);
    const next = mustSelect(state, `${color}-0`);
    expect(goti(next, `${color}-0`).position).toEqual({
      kind: "track",
      index: board.startIndex[color],
    });
  });

  it.each(COLORS)("%s cannot leave the yard without a 6", (color) => {
    const state = mustRoll(setTurn(five(), color), 5);
    expect(state.phase).toBe("WAITING_FOR_ROLL");
    expect(getLegalGotiIds(five(), 5)).toEqual([]);
  });

  it.each(COLORS)("%s moves exactly N cells on the shared track", (color) => {
    const start = board.startIndex[color]!;
    let state = place(setTurn(five(), color), `${color}-0`, { kind: "track", index: start });
    state = mustSelect(mustRoll(state, 4), `${color}-0`);
    expect(goti(state, `${color}-0`).position).toEqual({
      kind: "track",
      index: (start + 4) % 65,
    });
  });

  it("wraps orange across the shared-track origin without skipping", () => {
    const path = buildMovePath({ kind: "track", index: 63 }, 4, "orange", board, rules);
    expect(path).toEqual([
      { kind: "track", index: 64 },
      { kind: "track", index: 0 },
      { kind: "track", index: 1 },
      { kind: "track", index: 2 },
    ]);
  });

  it.each(COLORS)("%s enters home from their last shared cell", (color) => {
    const last = board.lastTrackIndex[color]!;
    const path = buildMovePath({ kind: "track", index: last }, 1, color, board, rules);
    expect(path).toEqual([{ kind: "homeColumn", color, index: 0 }]);
  });

  it.each(COLORS)("%s routes multi-step rolls into its private home column", (color) => {
    const last = board.lastTrackIndex[color]!;
    expect(buildMovePath({ kind: "track", index: last }, 3, color, board, rules)).toEqual([
      { kind: "homeColumn", color, index: 0 },
      { kind: "homeColumn", color, index: 1 },
      { kind: "homeColumn", color, index: 2 },
    ]);
  });

  it.each(COLORS)("%s finishes exactly from home index 4 with a 1", (color) => {
    let state = place(setTurn(five(), color), `${color}-0`, {
      kind: "homeColumn",
      color,
      index: 4,
    });
    state = mustSelect(mustRoll(state, 1), `${color}-0`);
    expect(goti(state, `${color}-0`).position).toEqual({ kind: "finished", color });
  });

  it.each(COLORS)("%s overshoot of home is illegal", (color) => {
    const state = place(setTurn(five(), color), `${color}-0`, {
      kind: "homeColumn",
      color,
      index: 3,
    });
    expect(buildMovePath({ kind: "homeColumn", color, index: 3 }, 5, color, board, rules)).toBeNull();
    expect(mustRoll(state, 5).legalGotiIds).not.toContain(`${color}-0`);
  });

  it.each(COLORS)("%s cannot capture on the shared track after crossing home entry", (color) => {
    const opponent = COLORS.find((candidate) => candidate !== color)!;
    const last = board.lastTrackIndex[color]!;
    const forbiddenTrackDestination = (last + 3) % board.trackLength;
    let state = place(setTurn(five(), color), `${color}-0`, { kind: "track", index: last });
    state = place(state, `${opponent}-0`, { kind: "track", index: forbiddenTrackDestination });
    const rolled = mustRoll(state, 3);
    const move = getLegalMoves(rolled, 3).find((candidate) => candidate.gotiId === `${color}-0`);
    expect(move?.path).toEqual([
      { kind: "homeColumn", color, index: 0 },
      { kind: "homeColumn", color, index: 1 },
      { kind: "homeColumn", color, index: 2 },
    ]);
    expect(move?.capturesGotiIds).toEqual([]);
    state = mustSelect(rolled, `${color}-0`);
    expect(goti(state, `${color}-0`).position).toEqual({ kind: "homeColumn", color, index: 2 });
    expect(goti(state, `${opponent}-0`).position).toEqual({
      kind: "track",
      index: forbiddenTrackDestination,
    });
  });
});

describe("5-player safe squares, capture, and groups", () => {
  it("treats every start and star as safe", () => {
    for (const index of INDIAN_FIVE_ARM_SAFE_INDICES) {
      const prev = (index + 64) % 65;
      const attacker = COLORS.find((color) => {
        const last = board.lastTrackIndex[color]!;
        return last !== prev && (last + 1) % board.trackLength !== prev;
      });
      const defender = COLORS.find((color) => color !== attacker);
      if (attacker === undefined || defender === undefined) {
        throw new Error("Need an attacker who remains on the shared track");
      }
      let state = place(five(), `${attacker}-0`, { kind: "track", index: prev });
      state = place(state, `${defender}-0`, { kind: "track", index });
      state = mustSelect(mustRoll(setTurn(state, attacker), 1), `${attacker}-0`);
      expect(goti(state, `${defender}-0`).position).toEqual({ kind: "track", index });
      expect(goti(state, `${attacker}-0`).position).toEqual({ kind: "track", index });
    }
  });

  it("captures between every pair of colours on a non-safe cell", () => {
    for (const attacker of COLORS) {
      for (const defender of COLORS) {
        if (attacker === defender) {
          continue;
        }
        let state = place(five(), `${attacker}-0`, { kind: "track", index: 1 });
        state = place(state, `${defender}-0`, { kind: "track", index: 4 });
        expect(capturableGotiIdsAt(state, { kind: "track", index: 4 }, attacker)).toEqual([
          `${defender}-0`,
        ]);
        state = mustSelect(mustRoll(setTurn(state, attacker), 3), `${attacker}-0`);
        expect(goti(state, `${defender}-0`).position).toEqual({
          kind: "yard",
          color: defender,
          slot: 0,
        });
        expect(goti(state, `${attacker}-0`).position).toEqual({ kind: "track", index: 4 });
      }
    }
  });

  it("does not capture while passing through an opponent", () => {
    let state = place(setTurn(five(), "red"), "red-0", { kind: "track", index: 1 });
    state = place(state, "orange-0", { kind: "track", index: 3 });
    state = mustSelect(mustRoll(state, 4), "red-0");
    expect(goti(state, "orange-0").position).toEqual({ kind: "track", index: 3 });
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 5 });
  });

  it("protects a same-colour group and lets opponents pass through", () => {
    let state = place(setTurn(five(), "red"), "orange-0", { kind: "track", index: 4 });
    state = place(state, "orange-1", { kind: "track", index: 4 });
    state = place(state, "red-0", { kind: "track", index: 1 });
    expect(isProtectedGroup(state, { kind: "track", index: 4 }, "orange")).toBe(true);
    expect(capturableGotiIdsAt(state, { kind: "track", index: 4 }, "red")).toEqual([]);
    const blocked = mustRoll(state, 3);
    expect(blocked.legalGotiIds).not.toContain("red-0");
    state = mustSelect(mustRoll(state, 5), "red-0");
    expect(goti(state, "red-0").position).toEqual({ kind: "track", index: 6 });
    expect(goti(state, "orange-0").position).toEqual({ kind: "track", index: 4 });
  });
});

describe("5-player sixes, extra turns, victory, and invalid actions", () => {
  it("grants an extra turn after a valid 6", () => {
    const state = mustSelect(mustRoll(setTurn(five(), "red"), 6), "red-0");
    expect(state.players[state.currentPlayerIndex]?.color).toBe("red");
    expect(state.phase).toBe("WAITING_FOR_ROLL");
  });

  it("waits for the roll after a third consecutive 6 before cancelling", () => {
    let state = mustSelect(mustRoll(setTurn(five(), "red"), 6), "red-0");
    state = mustSelect(mustRoll(state, 6), "red-0");
    state = mustSelect(mustRoll(state, 6), "red-0");
    expect(state.consecutiveSixCount).toBe(3);
    const fourth = mustRoll(state, 2);
    expect(fourth.players[fourth.currentPlayerIndex]?.color).toBe("green");
    expect(goti(fourth, "red-0").position).toEqual({ kind: "yard", color: "red", slot: 0 });
  });

  it("grants an extra turn after capture", () => {
    let state = place(setTurn(five(), "red"), "red-0", { kind: "track", index: 1 });
    state = place(state, "orange-0", { kind: "track", index: 5 });
    const result = applyAction(mustRoll(state, 4), { type: "SELECT_GOTI", gotiId: "red-0" });
    const next = unwrap(result);
    expect(result.ok && result.events.some((event) => event.type === "EXTRA_TURN_GRANTED")).toBe(true);
    expect(next.players[next.currentPlayerIndex]?.color).toBe("red");
  });

  it("ranks the first player to finish four gotis and continues the 5-player game", () => {
    let state = five();
    state = place(state, "red-0", { kind: "finished", color: "red" });
    state = place(state, "red-1", { kind: "finished", color: "red" });
    state = place(state, "red-2", { kind: "finished", color: "red" });
    state = place(state, "red-3", { kind: "homeColumn", color: "red", index: 4 });
    const result = applyAction(mustRoll(setTurn(state, "red"), 1), { type: "SELECT_GOTI", gotiId: "red-3" });
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.state.status).toBe("IN_PROGRESS");
    expect(result.state.ranking).toEqual([{ color: "red", place: 1, automatic: false }]);
    expect(result.state.players[result.state.currentPlayerIndex]?.color).toBe("green");
  });

  it("assigns automatic last place when only one player remains unfinished", () => {
    function finishRemainingGoti(state: GameState, color: Color): GameState {
      let next = setTurn(state, color);
      next = place(next, `${color}-0`, { kind: "finished", color });
      next = place(next, `${color}-1`, { kind: "finished", color });
      next = place(next, `${color}-2`, { kind: "finished", color });
      next = place(next, `${color}-3`, { kind: "homeColumn", color, index: 4 });
      return unwrap(applyAction(mustRoll(next, 1), { type: "SELECT_GOTI", gotiId: `${color}-3` }));
    }

    let state = five();
    state = finishRemainingGoti(state, "red");
    state = finishRemainingGoti(state, "green");
    state = finishRemainingGoti(state, "yellow");
    state = finishRemainingGoti(state, "blue");
    expect(state.status).toBe("COMPLETED");
    expect(state.ranking.map((entry) => entry.color)).toEqual([
      "red",
      "green",
      "yellow",
      "blue",
      "orange",
    ]);
    expect(state.ranking[4]).toEqual({ color: "orange", place: 5, automatic: true });
  });

  it("rejects selecting another player's goti", () => {
    const rolled = mustRoll(five(), 6);
    const result = applyAction(rolled, { type: "SELECT_GOTI", gotiId: "orange-0" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("NOT_YOUR_GOTI");
    }
  });

  it("rejects selecting an illegal goti after a non-entering roll", () => {
    let state = place(setTurn(five(), "red"), "red-0", { kind: "homeColumn", color: "red", index: 3 });
    state = place(state, "red-1", { kind: "track", index: 0 });
    const rolled = mustRoll(state, 5);
    expect(rolled.phase).toBe("MOVE_SELECTION");
    const result = applyAction(rolled, { type: "SELECT_GOTI", gotiId: "red-0" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("ILLEGAL_GOTI");
    }
  });
});

describe("2/3/4-player four-arm regression", () => {
  it("keeps 2, 3, and 4 players on the 52-cell Indian four-arm board", () => {
    const two = createGame({ playerCount: 2, gameId: "reg-2" });
    const three = createGame({ playerCount: 3, gameId: "reg-3" });
    const four = createGame({ playerCount: 4, gameId: "reg-4" });
    expect(two.players.map((player) => player.color)).toEqual(["red", "yellow"]);
    expect(three.players.map((player) => player.color)).toEqual(["red", "green", "yellow"]);
    expect(four.players.map((player) => player.color)).toEqual(["red", "green", "yellow", "blue"]);
    for (const state of [two, three, four]) {
      expect(state.board.trackLength).toBe(52);
      expect(state.board.id).toMatch(/^indian-four-arm-/);
      expect(state.board.startIndex.red).toBe(0);
      expect(state.board.lastTrackIndex.red).toBe(50);
      expect(collectInvariantViolations(state)).toEqual([]);
    }
    expect(getLegalMoves(mustRoll(two, 6), 6)).toHaveLength(4);
  });
});
