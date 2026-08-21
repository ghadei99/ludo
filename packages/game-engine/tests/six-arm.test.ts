import { describe, expect, it } from "vitest";
import { buildMovePath, createGame, createIndianSixArmBoard, NATURAL_LUDO_INDIAN_V1, remainingStepsToFinish } from "../src/index.js";

const colors = ["red", "green", "yellow", "blue", "orange", "purple"] as const;
const board = createIndianSixArmBoard();

describe("6-player radial board", () => {
  it("creates six equal arms and 24 gotis", () => {
    const game = createGame({ playerCount: 6, gameId: "six" });
    expect(game.gotis).toHaveLength(24);
    expect(game.board.trackLength).toBe(78);
    expect(new Set(colors.map((color) => board.startIndex[color])).size).toBe(6);
  });

  it.each(colors)("routes %s into its private home lane", (color) => {
    const last = board.lastTrackIndex[color]!;
    expect(buildMovePath({ kind: "track", index: last }, 3, color, board, NATURAL_LUDO_INDIAN_V1)).toEqual([
      { kind: "homeColumn", color, index: 0 },
      { kind: "homeColumn", color, index: 1 },
      { kind: "homeColumn", color, index: 2 },
    ]);
  });

  it("gives every color the same route length", () => {
    const lengths = colors.map((color) => remainingStepsToFinish({ kind: "track", index: board.startIndex[color]! }, color, board));
    expect(new Set(lengths).size).toBe(1);
    expect(lengths[0]).toBe(82);
  });

  it.each(colors)("requires %s to finish exactly", (color) => {
    expect(buildMovePath({ kind: "homeColumn", color, index: 2 }, 3, color, board, NATURAL_LUDO_INDIAN_V1)?.at(-1)).toEqual({ kind: "finished", color });
    expect(buildMovePath({ kind: "homeColumn", color, index: 2 }, 4, color, board, NATURAL_LUDO_INDIAN_V1)).toBeNull();
  });
});
