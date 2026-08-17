import type { Action, EngineError, GameState } from "../state/types.js";

export function reject(state: GameState, code: EngineError["code"], message: string): { ok: false; state: GameState; error: EngineError } {
  return { ok: false, state, error: { code, message } };
}

export function assertPlayable(state: GameState, action: Action): EngineError | null {
  if (state.status === "COMPLETED" || state.phase === "GAME_COMPLETE") {
    return { code: "GAME_COMPLETE", message: "The game is complete; no further actions are allowed." };
  }
  if (action.type === "ROLL_DICE") {
    if (state.phase !== "WAITING_FOR_ROLL") {
      return { code: "WRONG_PHASE", message: `Cannot roll during phase ${state.phase}.` };
    }
  }
  if (action.type === "SELECT_GOTI") {
    if (state.phase !== "MOVE_SELECTION") {
      return { code: "WRONG_PHASE", message: `Cannot select a goti during phase ${state.phase}.` };
    }
  }
  return null;
}
