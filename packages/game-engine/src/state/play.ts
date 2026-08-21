import { returnToYard } from "../capture/capture.js";
import { getLegalMoves } from "../movement/legalMoves.js";
import { pathDestination } from "../movement/pathBuilder.js";
import { currentPlayer, nextPlayerIndex } from "../turns/turns.js";
import { assertPlayable, reject } from "../validation/validateAction.js";
import { applyPlayerFinish, hasWon } from "../victory/victory.js";
import type { DiceFace, EngineResult, GameEvent, GameState, Goti } from "./types.js";

function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

function replaceGoti(gotis: readonly Goti[], id: string, position: Goti["position"]): Goti[] {
  return gotis.map((goti) => (goti.id === id ? { ...goti, position } : goti));
}

function endTurn(state: GameState, events: GameEvent[]): GameState {
  const from = currentPlayer(state);
  const nextIndex = nextPlayerIndex(state);
  const next = state.players[nextIndex];
  if (!next) {
    throw new Error("Missing next player");
  }
  const turnNumber = state.turnNumber + 1;
  events.push({
    type: "TURN_CHANGED",
    fromColor: from.color,
    toColor: next.color,
    turnNumber,
  });
  return {
    ...state,
    currentPlayerIndex: nextIndex,
    turnNumber,
    phase: "WAITING_FOR_ROLL",
    consecutiveSixCount: 0,
    sixStreakStartGotis: null,
    currentDice: null,
    legalGotiIds: [],
  };
}

function grantExtraTurn(state: GameState, events: GameEvent[], reason: "six" | "capture" | "six_and_capture"): GameState {
  events.push({
    type: "EXTRA_TURN_GRANTED",
    playerColor: currentPlayer(state).color,
    reason,
  });
  return {
    ...state,
    phase: "WAITING_FOR_ROLL",
    currentDice: null,
    legalGotiIds: [],
  };
}

function isDiceFace(value: number): value is DiceFace {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5 || value === 6;
}

function extraTurnReason(rolledSix: boolean, captured: boolean, rules: GameState["ruleset"]): "six" | "capture" | "six_and_capture" | null {
  const fromSix = rolledSix && rules.extraTurnOnSix;
  const fromCapture = captured && rules.extraTurnOnCapture;
  if (fromSix && fromCapture) {
    return "six_and_capture";
  }
  if (fromSix) {
    return "six";
  }
  if (fromCapture) {
    return "capture";
  }
  return null;
}

/**
 * Applies an already-generated face. Does not generate randomness.
 * Server production play must obtain the face from rollD6() first.
 * Local pass-and-play must obtain the face from the browser Web Crypto roller first.
 */
export function applyGeneratedRoll(state: GameState, result: number): EngineResult {
  const phaseError = assertPlayable(state, { type: "ROLL_DICE" });
  if (phaseError) {
    return { ok: false, state, error: phaseError };
  }
  if (!isDiceFace(result)) {
    return reject(state, "INVALID_DICE", "Dice result must be an integer from 1 to 6.");
  }

  const next = cloneState(state);
  const player = currentPlayer(next);
  const events: GameEvent[] = [
    { type: "DICE_ROLLED", playerColor: player.color, result, turnNumber: next.turnNumber },
  ];

  const previousSixCount = next.consecutiveSixCount;
  if (result === 6 && previousSixCount === 0) {
    next.sixStreakStartGotis = structuredClone(next.gotis);
  }

  const shouldCancelSixStreak =
    result !== 6 &&
    previousSixCount > 0 &&
    previousSixCount % 3 === 0 &&
    next.ruleset.thirdConsecutiveSixVoidsTurn;

  if (shouldCancelSixStreak) {
    if (next.sixStreakStartGotis) {
      next.gotis = structuredClone(next.sixStreakStartGotis);
    }
    events.push({
      type: "THIRD_SIX_VOIDED",
      playerColor: player.color,
      sixCount: previousSixCount,
      turnNumber: next.turnNumber,
    });
  }

  if (result !== 6) {
    next.sixStreakStartGotis = null;
  }

  const consecutive = result === 6 ? previousSixCount + 1 : 0;
  next.consecutiveSixCount = consecutive;
  next.currentDice = result;

  const legal = getLegalMoves(next, result);
  next.legalGotiIds = legal.map((move) => move.gotiId);

  if (legal.length === 0) {
    const extraFromSix = result === 6 && next.ruleset.extraTurnOnSix;
    if (extraFromSix) {
      return { ok: true, state: grantExtraTurn(next, events, "six"), events };
    }
    return { ok: true, state: endTurn(next, events), events };
  }

  next.phase = "MOVE_SELECTION";
  return { ok: true, state: next, events };
}

export function selectGoti(state: GameState, gotiId: string): EngineResult {
  const phaseError = assertPlayable(state, { type: "SELECT_GOTI", gotiId });
  if (phaseError) {
    return { ok: false, state, error: phaseError };
  }
  if (state.currentDice === null) {
    return reject(state, "WRONG_PHASE", "No dice result is available to move with.");
  }

  const player = currentPlayer(state);
  const goti = state.gotis.find((item) => item.id === gotiId);
  if (!goti) {
    return reject(state, "ILLEGAL_GOTI", `Unknown goti ${gotiId}.`);
  }
  if (goti.color !== player.color) {
    return reject(state, "NOT_YOUR_GOTI", "Cannot select another player's goti.");
  }

  const legal = getLegalMoves(state, state.currentDice);
  const move = legal.find((item) => item.gotiId === gotiId);
  if (!move) {
    return reject(state, "ILLEGAL_GOTI", "That goti has no legal move for this dice result.");
  }

  const next = cloneState(state);
  const events: GameEvent[] = [];
  const destination = pathDestination(move.path);
  if (!destination) {
    return reject(state, "ILLEGAL_GOTI", "Move path is empty.");
  }

  next.gotis = replaceGoti(next.gotis, gotiId, destination);

  if (move.entersBoard) {
    events.push({ type: "GOTI_ENTERED_BOARD", gotiId, path: move.path });
  } else {
    events.push({ type: "GOTI_MOVED", gotiId, path: move.path });
  }

  if (destination.kind === "finished") {
    events.push({ type: "GOTI_FINISHED", gotiId });
  }

  let captured = false;
  for (const capturedId of move.capturesGotiIds) {
    const victim = next.gotis.find((item) => item.id === capturedId);
    if (!victim) {
      continue;
    }
    const yard = returnToYard(victim);
    next.gotis = replaceGoti(next.gotis, capturedId, yard);
    events.push({ type: "GOTI_CAPTURED", capturedGotiId: capturedId, byGotiId: gotiId, returnedTo: yard });
    captured = true;
  }

  if (hasWon(next, player.color)) {
    const afterFinish = applyPlayerFinish(next, player.color, events);
    afterFinish.currentDice = null;
    afterFinish.legalGotiIds = [];
    if (afterFinish.status === "COMPLETED") {
      return { ok: true, state: afterFinish, events };
    }
    return { ok: true, state: endTurn(afterFinish, events), events };
  }

  const rolledSix = state.currentDice === 6;
  const extra = extraTurnReason(rolledSix, captured, next.ruleset);
  next.legalGotiIds = [];
  next.currentDice = null;

  if (extra) {
    return { ok: true, state: grantExtraTurn(next, events, extra), events };
  }
  return { ok: true, state: endTurn(next, events), events };
}
