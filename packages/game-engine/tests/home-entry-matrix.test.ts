import { describe, expect, it } from "vitest";
import { createGame, selectGoti } from "../src/index.js";
import type { Color, DiceFace, GameState, Position } from "../src/index.js";
import { goti, mustRoll, place } from "./helpers.js";

const playerCounts = [2, 3, 4, 5, 6] as const;
const diceFaces = [1, 2, 3, 4, 5, 6] as const;

function setTurn(state: GameState, color: Color): GameState {
  const currentPlayerIndex = state.players.findIndex((player) => player.color === color);
  if (currentPlayerIndex < 0) throw new Error(`Missing player ${color}`);
  return {
    ...state,
    currentPlayerIndex,
    phase: "WAITING_FOR_ROLL",
    currentDice: null,
    legalGotiIds: [],
    consecutiveSixCount: 0,
  };
}

const cases = playerCounts.flatMap((playerCount) => {
  const state = createGame({ playerCount, gameId: `matrix-source-${playerCount}` });
  return state.players.flatMap((player) =>
    diceFaces.map((dice) => ({ playerCount, color: player.color, dice })),
  );
});

describe("home-entry matrix for every supported player and dice count", () => {
  it.each(cases)(
    "$playerCount-player: $color rolls $dice at home entry without capturing the next shared cell",
    ({ playerCount, color, dice }) => {
      let state = createGame({ playerCount, gameId: `home-entry-${playerCount}-${color}-${dice}` });
      const opponent = state.players.find((player) => player.color !== color);
      if (!opponent) throw new Error("Home-entry capture test requires an opponent");

      const last = state.board.lastTrackIndex[color]!;
      const nextSharedCell = (last + 1) % state.board.trackLength;
      state = place(state, `${color}-0`, { kind: "track", index: last });
      state = place(state, `${opponent.color}-0`, { kind: "track", index: nextSharedCell });
      state = mustRoll(setTurn(state, color), dice as DiceFace);

      const result = selectGoti(state, `${color}-0`);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const expected: Position = dice === 6
        ? { kind: "finished", color }
        : { kind: "homeColumn", color, index: dice - 1 };
      expect(goti(result.state, `${color}-0`).position).toEqual(expected);
      expect(goti(result.state, `${opponent.color}-0`).position).toEqual({
        kind: "track",
        index: nextSharedCell,
      });
      expect(result.events.some((event) => event.type === "GOTI_CAPTURED")).toBe(false);
    },
  );

  const twoStepCases = playerCounts.flatMap((playerCount) => {
    const state = createGame({ playerCount, gameId: `two-step-source-${playerCount}` });
    return state.players.map((player) => ({ playerCount, color: player.color }));
  });

  it.each(twoStepCases)(
    "$playerCount-player: $color turns into home when rolling 2 from one cell before entry",
    ({ playerCount, color }) => {
      let state = createGame({ playerCount, gameId: `two-step-entry-${playerCount}-${color}` });
      const opponent = state.players.find((player) => player.color !== color);
      if (!opponent) throw new Error("Home-entry capture test requires an opponent");

      const last = state.board.lastTrackIndex[color]!;
      const beforeLast = (last - 1 + state.board.trackLength) % state.board.trackLength;
      const forbiddenSharedCell = (last + 1) % state.board.trackLength;
      state = place(state, `${color}-0`, { kind: "track", index: beforeLast });
      state = place(state, `${opponent.color}-0`, { kind: "track", index: forbiddenSharedCell });
      state = mustRoll(setTurn(state, color), 2);

      const result = selectGoti(state, `${color}-0`);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(goti(result.state, `${color}-0`).position).toEqual({
        kind: "homeColumn",
        color,
        index: 0,
      });
      expect(goti(result.state, `${opponent.color}-0`).position).toEqual({
        kind: "track",
        index: forbiddenSharedCell,
      });
      expect(result.events.some((event) => event.type === "GOTI_CAPTURED")).toBe(false);
    },
  );
});
