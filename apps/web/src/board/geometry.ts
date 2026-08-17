import type { Color, Position } from "@natural-ludo/game-engine/client";

export type Cell = { x: number; y: number };

export const TRACK_CELLS: readonly Cell[] = [
  { x: 6, y: 13 },
  { x: 6, y: 12 },
  { x: 6, y: 11 },
  { x: 6, y: 10 },
  { x: 6, y: 9 },
  { x: 5, y: 8 },
  { x: 4, y: 8 },
  { x: 3, y: 8 },
  { x: 2, y: 8 },
  { x: 1, y: 8 },
  { x: 0, y: 8 },
  { x: 0, y: 7 },
  { x: 0, y: 6 },
  { x: 1, y: 6 },
  { x: 2, y: 6 },
  { x: 3, y: 6 },
  { x: 4, y: 6 },
  { x: 5, y: 6 },
  { x: 6, y: 5 },
  { x: 6, y: 4 },
  { x: 6, y: 3 },
  { x: 6, y: 2 },
  { x: 6, y: 1 },
  { x: 6, y: 0 },
  { x: 7, y: 0 },
  { x: 8, y: 0 },
  { x: 8, y: 1 },
  { x: 8, y: 2 },
  { x: 8, y: 3 },
  { x: 8, y: 4 },
  { x: 8, y: 5 },
  { x: 9, y: 6 },
  { x: 10, y: 6 },
  { x: 11, y: 6 },
  { x: 12, y: 6 },
  { x: 13, y: 6 },
  { x: 14, y: 6 },
  { x: 14, y: 7 },
  { x: 14, y: 8 },
  { x: 13, y: 8 },
  { x: 12, y: 8 },
  { x: 11, y: 8 },
  { x: 10, y: 8 },
  { x: 9, y: 8 },
  { x: 8, y: 9 },
  { x: 8, y: 10 },
  { x: 8, y: 11 },
  { x: 8, y: 12 },
  { x: 8, y: 13 },
  { x: 8, y: 14 },
  { x: 7, y: 14 },
  { x: 6, y: 14 },
];

const HOME_COLUMNS: Record<string, Cell[]> = {
  red: [
    { x: 7, y: 13 },
    { x: 7, y: 12 },
    { x: 7, y: 11 },
    { x: 7, y: 10 },
    { x: 7, y: 9 },
  ],
  green: [
    { x: 1, y: 7 },
    { x: 2, y: 7 },
    { x: 3, y: 7 },
    { x: 4, y: 7 },
    { x: 5, y: 7 },
  ],
  yellow: [
    { x: 7, y: 1 },
    { x: 7, y: 2 },
    { x: 7, y: 3 },
    { x: 7, y: 4 },
    { x: 7, y: 5 },
  ],
  blue: [
    { x: 13, y: 7 },
    { x: 12, y: 7 },
    { x: 11, y: 7 },
    { x: 10, y: 7 },
    { x: 9, y: 7 },
  ],
};

const YARD_CELLS: Record<string, Cell[]> = {
  red: [
    { x: 1, y: 10 },
    { x: 3, y: 10 },
    { x: 1, y: 12 },
    { x: 3, y: 12 },
  ],
  green: [
    { x: 1, y: 1 },
    { x: 3, y: 1 },
    { x: 1, y: 3 },
    { x: 3, y: 3 },
  ],
  yellow: [
    { x: 10, y: 1 },
    { x: 12, y: 1 },
    { x: 10, y: 3 },
    { x: 12, y: 3 },
  ],
  blue: [
    { x: 10, y: 10 },
    { x: 12, y: 10 },
    { x: 10, y: 12 },
    { x: 12, y: 12 },
  ],
};

const FINISH: Cell = { x: 7, y: 7 };

export function positionToCell(position: Position): Cell | null {
  switch (position.kind) {
    case "track":
      return TRACK_CELLS[position.index] ?? null;
    case "homeColumn":
      return HOME_COLUMNS[position.color]?.[position.index] ?? null;
    case "yard":
      return YARD_CELLS[position.color]?.[position.slot] ?? null;
    case "finished":
      return FINISH;
  }
}

export function yardBounds(color: Color): { x: number; y: number } {
  if (color === "green") {
    return { x: 0, y: 0 };
  }
  if (color === "yellow") {
    return { x: 9, y: 0 };
  }
  if (color === "blue") {
    return { x: 9, y: 9 };
  }
  return { x: 0, y: 9 };
}

export const HOME_COLUMN_CELLS = HOME_COLUMNS;
export const YARD_SLOT_CELLS = YARD_CELLS;
export const FINISH_CELL = FINISH;

export const START_TRACK_INDEX: Record<string, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

export const STAR_TRACK_INDEX: Record<string, number> = {
  red: 8,
  green: 21,
  yellow: 34,
  blue: 47,
};

export function cellCenter(cell: Cell): { x: number; y: number } {
  return { x: cell.x + 0.5, y: cell.y + 0.5 };
}

export function stackOffset(index: number, total: number): Cell {
  if (total <= 1) {
    return { x: 0, y: 0 };
  }
  const spread = 0.12;
  const from = index - (total - 1) / 2;
  return { x: from * spread, y: from * -spread };
}

export function lerpCell(from: Cell, to: Cell, t: number): Cell {
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}
