import { isSafePosition, positionsEqual } from "../board/path.js";
import type { GameState, Goti, Position } from "../state/types.js";

export function gotisAt(state: GameState, position: Position): Goti[] {
  return state.gotis.filter((goti) => positionsEqual(goti.position, position));
}

export function sameColorCountAt(state: GameState, position: Position, color: string): number {
  return gotisAt(state, position).filter((goti) => goti.color === color).length;
}

export function isProtectedGroup(state: GameState, position: Position, color: string): boolean {
  if (!state.ruleset.groupsProtectFromCapture) {
    return false;
  }
  if (position.kind !== "track") {
    return false;
  }
  return sameColorCountAt(state, position, color) >= 2;
}

export function destinationBlockedByOpponentGroup(state: GameState, destination: Position, moverColor: string): boolean {
  if (destination.kind !== "track") {
    return false;
  }
  const opponentColors = new Set(
    gotisAt(state, destination)
      .filter((goti) => goti.color !== moverColor)
      .map((goti) => goti.color),
  );
  for (const color of opponentColors) {
    if (isProtectedGroup(state, destination, color)) {
      return true;
    }
  }
  return false;
}

export function capturableGotiIdsAt(state: GameState, destination: Position, moverColor: string): string[] {
  if (destination.kind !== "track") {
    return [];
  }
  if (isSafePosition(destination, state.board)) {
    return [];
  }

  const captured: string[] = [];
  const opponents = new Set(
    gotisAt(state, destination)
      .filter((goti) => goti.color !== moverColor)
      .map((goti) => goti.color),
  );

  for (const color of opponents) {
    if (isProtectedGroup(state, destination, color)) {
      continue;
    }
    const singles = gotisAt(state, destination).filter((goti) => goti.color === color);
    if (singles.length === 1 && singles[0]) {
      captured.push(singles[0].id);
    }
  }
  return captured;
}

export function returnToYard(goti: Goti): Position {
  return { kind: "yard", color: goti.color, slot: goti.index };
}
