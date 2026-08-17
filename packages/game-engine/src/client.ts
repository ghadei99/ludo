/**
 * Browser-safe engine surface.
 * Authoritative server dice stays on the main package entry.
 */
export type {
  Action,
  BoardConfig,
  Color,
  DiceFace,
  EngineError,
  EngineResult,
  GameEvent,
  GamePhase,
  GameState,
  GeometryStatus,
  Goti,
  LegalMove,
  Position,
  RankingEntry,
  Ruleset,
} from "./state/types.js";

export { finishedGotiCount } from "./victory/victory.js";
export { createGame } from "./state/createGame.js";
export { applyGeneratedRoll, selectGoti } from "./state/play.js";
export { currentPlayer } from "./turns/turns.js";
export {
  INDIAN_FOUR_ARM_SAFE_INDICES,
  INDIAN_FOUR_ARM_COLORS,
  colorsForIndianPlayerCount,
} from "./board/indianFourArm.js";
export { positionsEqual, isSafePosition, isValidPosition } from "./board/path.js";
