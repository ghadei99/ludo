import { isValidPosition, positionsEqual } from "../board/path.js";
import type { GameState } from "./types.js";

export type InvariantViolation = string;

export function collectInvariantViolations(state: GameState): InvariantViolation[] {
  const violations: InvariantViolation[] = [];
  const expectedGotiCount = state.players.length * state.ruleset.gotisPerPlayer;
  if (state.gotis.length !== expectedGotiCount) {
    violations.push(`Expected ${expectedGotiCount} gotis, found ${state.gotis.length}`);
  }

  const ids = new Set<string>();
  for (const goti of state.gotis) {
    if (ids.has(goti.id)) {
      violations.push(`Duplicate goti id ${goti.id}`);
    }
    ids.add(goti.id);
    const player = state.players.find((item) => item.color === goti.color);
    if (!player) {
      violations.push(`Goti ${goti.id} has a color with no player`);
    }
    if (goti.id !== `${goti.color}-${goti.index}`) {
      violations.push(`Goti ${goti.id} id does not match color/index`);
    }
    if (!isValidPosition(goti.position, goti.color, state.board)) {
      violations.push(`Goti ${goti.id} occupies an impossible position`);
    }
    if (goti.position.kind === "yard" && goti.position.color !== goti.color) {
      violations.push(`Goti ${goti.id} changed color via yard occupancy`);
    }
    if (goti.position.kind === "homeColumn" && goti.position.color !== goti.color) {
      violations.push(`Goti ${goti.id} entered another color home column`);
    }
    if (goti.position.kind === "finished" && goti.position.color !== goti.color) {
      violations.push(`Goti ${goti.id} finished as another color`);
    }
  }

  if (state.currentPlayerIndex < 0 || state.currentPlayerIndex >= state.players.length) {
    violations.push("currentPlayerIndex out of range");
  }
  if (state.consecutiveSixCount < 0) {
    violations.push("consecutiveSixCount cannot be negative");
  }
  if (state.phase === "MOVE_SELECTION" && state.currentDice === null) {
    violations.push("MOVE_SELECTION requires currentDice");
  }
  if (state.phase === "WAITING_FOR_ROLL" && state.currentDice !== null && state.status === "IN_PROGRESS") {
    violations.push("WAITING_FOR_ROLL should clear currentDice");
  }
  if (state.status === "COMPLETED" && state.phase !== "GAME_COMPLETE") {
    violations.push("Completed games must be GAME_COMPLETE");
  }
  if (state.status === "COMPLETED" && state.ranking.length !== state.players.length) {
    violations.push("Completed games must rank every player");
  }
  const places = state.ranking.map((entry) => entry.place);
  if (new Set(places).size !== places.length) {
    violations.push("Ranking places must be unique");
  }

  for (const goti of state.gotis) {
    if (goti.position.kind !== "yard") {
      continue;
    }
    const clash = state.gotis.find(
      (other) => other.id !== goti.id && positionsEqual(other.position, goti.position),
    );
    if (clash) {
      violations.push(`Two gotis share yard slot ${goti.position.slot} for ${goti.color}`);
    }
  }

  return violations;
}

export function assertInvariants(state: GameState): void {
  const violations = collectInvariantViolations(state);
  if (violations.length > 0) {
    throw new Error(`Invariant violations:\n${violations.join("\n")}`);
  }
}
