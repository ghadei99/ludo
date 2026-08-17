import { assertInvariants } from "../src/state/invariants.js";
import { applyAction, createGame, selectGoti } from "../src/index.js";
import { commitRollForTests } from "../src/testing.js";
import type { DiceFace, EngineResult, GameState, Position } from "../src/index.js";

export function unwrap(result: EngineResult): GameState {
  if (!result.ok) {
    throw new Error(`${result.error.code}: ${result.error.message}`);
  }
  assertInvariants(result.state);
  return result.state;
}

export function newGame(playerCount: 2 | 3 | 4 = 2): GameState {
  return createGame({ playerCount, gameId: "test-game" });
}

export function place(state: GameState, gotiId: string, position: Position): GameState {
  const next: GameState = {
    ...state,
    gotis: state.gotis.map((goti) => (goti.id === gotiId ? { ...goti, position } : goti)),
  };
  assertInvariants(next);
  return next;
}

export function roll(state: GameState, face: DiceFace): EngineResult {
  return commitRollForTests(state, face);
}

export function mustRoll(state: GameState, face: DiceFace): GameState {
  return unwrap(roll(state, face));
}

export function mustSelect(state: GameState, gotiId: string): GameState {
  return unwrap(selectGoti(state, gotiId));
}

export function applyRollDice(state: GameState): EngineResult {
  return applyAction(state, { type: "ROLL_DICE" });
}

export function goti(state: GameState, id: string) {
  const found = state.gotis.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Missing ${id}`);
  }
  return found;
}
