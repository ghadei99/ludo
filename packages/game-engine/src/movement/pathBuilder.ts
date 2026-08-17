import { entryPosition, stepForward } from "../board/path.js";
import type { BoardConfig, Color, DiceFace, Position, Ruleset } from "../state/types.js";

export function buildMovePath(
  from: Position,
  dice: DiceFace,
  color: Color,
  board: BoardConfig,
  rules: Ruleset,
): Position[] | null {
  if (from.kind === "finished") {
    return null;
  }
  if (from.kind === "yard") {
    if (rules.requireSixToEnter && dice !== 6) {
      return null;
    }
    return [entryPosition(color, board)];
  }

  const path: Position[] = [];
  let current: Position = from;
  for (let step = 0; step < dice; step += 1) {
    const next = stepForward(current, color, board);
    if (next === null) {
      return null;
    }
    path.push(next);
    current = next;
  }
  if (rules.exactFinish === false) {
    return path;
  }
  return path;
}

export function pathDestination(path: Position[]): Position | null {
  return path[path.length - 1] ?? null;
}
