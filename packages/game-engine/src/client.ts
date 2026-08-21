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
export {
  INDIAN_FIVE_ARM_SAFE_INDICES,
  INDIAN_FIVE_ARM_COLORS,
  INDIAN_FIVE_ARM_START_INDEX,
  INDIAN_FIVE_ARM_TRACK_LENGTH,
} from "./board/indianFiveArm.js";
export {
  INDIAN_SIX_ARM_SAFE_INDICES,
  INDIAN_SIX_ARM_COLORS,
  INDIAN_SIX_ARM_START_INDEX,
  INDIAN_SIX_ARM_TRACK_LENGTH,
} from "./board/indianSixArm.js";
export { positionsEqual, isSafePosition, isValidPosition } from "./board/path.js";
