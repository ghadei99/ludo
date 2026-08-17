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
  positionsEqual,
  isSafePosition,
  stepForward,
  entryPosition,
  yardPosition,
  isValidPosition,
} from "./board/path.js";
export { buildMovePath } from "./movement/pathBuilder.js";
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
