export { rollD6, DICE_ENTROPY_SOURCE } from "./dice/rollD6.js";
export { NATURAL_LUDO_INDIAN_V1, createRuleset } from "./rules/naturalLudoIndianV1.js";
export {
  createIndianFourArmBoard,
  createPlaceholderBoardForTests,
  getDefaultBoardConfig,
  geometryNotFinalizedMessage,
  colorsForIndianPlayerCount,
  INDIAN_FOUR_ARM_COLORS,
  INDIAN_FOUR_ARM_SAFE_INDICES,
} from "./board/indianFourArm.js";
export {
  createIndianFiveArmBoard,
  INDIAN_FIVE_ARM_COLORS,
  INDIAN_FIVE_ARM_SAFE_INDICES,
  INDIAN_FIVE_ARM_START_INDEX,
  INDIAN_FIVE_ARM_LAST_TRACK_INDEX,
  INDIAN_FIVE_ARM_TRACK_LENGTH,
  INDIAN_FIVE_ARM_HOME_COLUMN_LENGTH,
} from "./board/indianFiveArm.js";
export {
  positionsEqual,
  isSafePosition,
  stepForward,
  entryPosition,
  yardPosition,
  isValidPosition,
  remainingStepsToFinish,
} from "./board/path.js";
export { buildMovePath } from "./movement/pathBuilder.js";
export { createIndianSixArmBoard, INDIAN_SIX_ARM_COLORS, INDIAN_SIX_ARM_SAFE_INDICES, INDIAN_SIX_ARM_START_INDEX, INDIAN_SIX_ARM_LAST_TRACK_INDEX, INDIAN_SIX_ARM_TRACK_LENGTH } from "./board/indianSixArm.js";
export { getLegalMoves, getLegalGotiIds } from "./movement/legalMoves.js";
export { capturableGotiIdsAt, isProtectedGroup, gotisAt, returnToYard, destinationBlockedByOpponentGroup } from "./capture/capture.js";
export { currentPlayer, nextPlayerIndex } from "./turns/turns.js";
export { hasWon, finishedGotiCount, isRanked, visibleRanking, applyPlayerFinish } from "./victory/victory.js";
export { createGame } from "./state/createGame.js";
export { applyAction, applyAuthoritativeRoll, selectGoti } from "./state/applyAction.js";
export { collectInvariantViolations, assertInvariants } from "./state/invariants.js";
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
