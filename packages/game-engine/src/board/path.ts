import type { BoardConfig, Color, Position } from "../state/types.js";

export function positionsEqual(a: Position, b: Position): boolean {
  if (a.kind !== b.kind) {
    return false;
  }
  switch (a.kind) {
    case "yard":
      return b.kind === "yard" && a.color === b.color && a.slot === b.slot;
    case "track":
      return b.kind === "track" && a.index === b.index;
    case "homeColumn":
      return b.kind === "homeColumn" && a.color === b.color && a.index === b.index;
    case "finished":
      return b.kind === "finished" && a.color === b.color;
  }
}

export function isOnBoard(position: Position): boolean {
  return position.kind === "track" || position.kind === "homeColumn";
}

export function isSafePosition(position: Position, board: BoardConfig): boolean {
  if (position.kind === "homeColumn" || position.kind === "finished" || position.kind === "yard") {
    return true;
  }
  return board.safeTrackIndices.includes(position.index);
}

export function nextTrackIndex(index: number, board: BoardConfig): number {
  return (index + 1) % board.trackLength;
}

export function stepForward(position: Position, color: Color, board: BoardConfig): Position | null {
  if (position.kind === "yard" || position.kind === "finished") {
    return null;
  }
  if (position.kind === "track") {
    const last = board.lastTrackIndex[color];
    if (last === undefined) {
      return null;
    }
    const followingTrackCell = nextTrackIndex(last, board);
    const branchesBeforeCorner = nextTrackIndex(followingTrackCell, board) === board.startIndex[color];
    // `followingTrackCell` is unreachable by the owner during normal play on
    // four-arm boards, but Scenario Lab can inject any shared-track position.
    // Route that legacy/corner state home as well instead of allowing a wrap
    // and an impossible capture in another quadrant.
    if (position.index === last || (branchesBeforeCorner && position.index === followingTrackCell)) {
      return { kind: "homeColumn", color, index: 0 };
    }
    return { kind: "track", index: nextTrackIndex(position.index, board) };
  }
  if (position.index >= board.homeColumnLength - 1) {
    return { kind: "finished", color };
  }
  return { kind: "homeColumn", color, index: position.index + 1 };
}

export function remainingStepsToFinish(position: Position, color: Color, board: BoardConfig): number | null {
  if (position.kind === "yard") {
    return null;
  }
  if (position.kind === "finished") {
    return 0;
  }
  let current: Position = position;
  let steps = 0;
  const limit = board.trackLength + board.homeColumnLength + 2;
  while (current.kind !== "finished") {
    const next = stepForward(current, color, board);
    if (next === null) {
      return null;
    }
    current = next;
    steps += 1;
    if (steps > limit) {
      return null;
    }
  }
  return steps;
}

export function entryPosition(color: Color, board: BoardConfig): Position {
  const start = board.startIndex[color];
  if (start === undefined) {
    throw new Error(`Missing start index for color ${color}`);
  }
  return { kind: "track", index: start };
}

export function yardPosition(color: Color, slot: 0 | 1 | 2 | 3): Position {
  return { kind: "yard", color, slot };
}

export function isValidPosition(position: Position, color: Color, board: BoardConfig): boolean {
  switch (position.kind) {
    case "yard":
      return position.color === color && position.slot >= 0 && position.slot <= 3;
    case "track":
      return position.index >= 0 && position.index < board.trackLength;
    case "homeColumn":
      return (
        position.color === color &&
        position.index >= 0 &&
        position.index < board.homeColumnLength
      );
    case "finished":
      return position.color === color;
  }
}
