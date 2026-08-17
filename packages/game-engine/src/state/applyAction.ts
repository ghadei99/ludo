import { rollD6 } from "../dice/rollD6.js";
import { reject } from "../validation/validateAction.js";
import { applyGeneratedRoll, selectGoti } from "./play.js";
import type { Action, EngineResult, GameState } from "./types.js";

export { applyGeneratedRoll, selectGoti } from "./play.js";

export function applyAuthoritativeRoll(state: GameState): EngineResult {
  return applyGeneratedRoll(state, rollD6());
}

export function applyAction(state: GameState, action: Action): EngineResult {
  if (action.type === "ROLL_DICE") {
    return applyAuthoritativeRoll(state);
  }
  if (action.type === "SELECT_GOTI") {
    return selectGoti(state, action.gotiId);
  }
  return reject(state, "UNSUPPORTED_ACTION", "Unknown actions cannot change the game.");
}
