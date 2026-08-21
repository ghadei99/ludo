import { describe, expect, it } from "vitest";
import {
  applyAction,
  collectInvariantViolations,
  createGame,
  createPlaceholderBoardForTests,
  getDefaultBoardConfig,
  getLegalMoves,
} from "../src/index.js";
import { mustRoll, mustSelect, newGame, place } from "./helpers.js";

describe("player count configuration", () => {
  it("supports 2, 3, and 4 players on the Indian four-arm board", () => {
    for (const playerCount of [2, 3, 4] as const) {
      const state = createGame({ playerCount, gameId: `p${playerCount}` });
      expect(state.players).toHaveLength(playerCount);
      expect(state.gotis).toHaveLength(playerCount * 4);
      expect(state.board.geometryStatus).toBe("finalized");
      expect(state.board.trackLength).toBe(52);
      expect(collectInvariantViolations(state)).toEqual([]);
    }
  });

  it("supports 5 players on the finalized five-arm board", () => {
    const state = createGame({ playerCount: 5, gameId: "p5" });
    expect(state.players.map((player) => player.color)).toEqual(["blue", "red", "green", "yellow", "orange"]);
    expect(state.gotis).toHaveLength(20);
    expect(state.board.id).toBe("indian-five-arm-5p");
    expect(state.board.geometryStatus).toBe("finalized");
    expect(state.board.trackLength).toBe(65);
    expect(collectInvariantViolations(state)).toEqual([]);
  });

  it("supports 6 players on finalized symmetric radial geometry", () => {
    const board = getDefaultBoardConfig(6);
    const state = createGame({ playerCount: 6, gameId: "p6" });
    expect(board.geometryStatus).toBe("finalized");
    expect(board.trackLength).toBe(78);
    expect(state.players.map((player) => player.color)).toEqual(["yellow", "purple", "red", "green", "orange", "blue"]);
    expect(state.gotis).toHaveLength(24);
    expect(collectInvariantViolations(state)).toEqual([]);
  });

  it("can run rules on an explicit placeholder 6-player board for tests only", () => {
    const board = createPlaceholderBoardForTests(6);
    expect(board.geometryStatus).toBe("placeholder_for_tests_only");
    const state = createGame({
      playerCount: 6,
      board,
      gameId: "placeholder-6",
      allowPlaceholderBoard: true,
    });
    expect(state.players).toHaveLength(6);
    expect(state.gotis).toHaveLength(24);
    const rolled = mustRoll(state, 6);
    expect(getLegalMoves(rolled, 6).length).toBe(4);
    expect(rolled.players[0]?.color).toBe("red");
  });

  it("refuses placeholder geometry unless explicitly allowed", () => {
    expect(() =>
      createGame({
        playerCount: 6,
        board: createPlaceholderBoardForTests(6),
        gameId: "blocked-placeholder",
      }),
    ).toThrow(/Placeholder/);
  });
});

describe("invariants", () => {
  it("a dice roll does not move gotis", () => {
    const before = newGame();
    const after = mustRoll(before, 6);
    expect(after.gotis.map((goti) => goti.position)).toEqual(before.gotis.map((goti) => goti.position));
  });

  it("a move does not change another player's goti unless a capture occurred", () => {
    let state = place(newGame(), "red-0", { kind: "track", index: 0 });
    const yellowBefore = state.gotis.filter((goti) => goti.color === "yellow");
    state = mustSelect(mustRoll(state, 3), "red-0");
    expect(state.gotis.filter((goti) => goti.color === "yellow")).toEqual(yellowBefore);
  });

  it("a goti cannot change color", () => {
    let state = mustSelect(mustRoll(newGame(), 6), "red-0");
    expect(state.gotis.find((goti) => goti.id === "red-0")?.color).toBe("red");
  });

  it("finished gotis cannot move backward", () => {
    const state = place(newGame(), "red-0", { kind: "finished", color: "red" });
    expect(getLegalMoves(state, 6).some((move) => move.gotiId === "red-0")).toBe(false);
  });

  it("state stays consistent after a sequence of legal actions", () => {
    let state = createGame({ playerCount: 2, gameId: "invariants" });
    state = mustSelect(mustRoll(state, 6), "red-0");
    state = mustSelect(mustRoll(state, 4), "red-0");
    expect(collectInvariantViolations(state)).toEqual([]);
    expect(state.currentPlayerIndex).toBe(1);
  });

  it("cannot act as another player", () => {
    const state = mustRoll(newGame(), 6);
    const result = applyAction(state, { type: "SELECT_GOTI", gotiId: "yellow-1" });
    expect(result.ok).toBe(false);
  });
});
