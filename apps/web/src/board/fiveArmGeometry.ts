import type { Color, Position } from "@natural-ludo/game-engine/client";
import {
  INDIAN_FIVE_ARM_COLORS,
  INDIAN_FIVE_ARM_SAFE_INDICES,
  INDIAN_FIVE_ARM_START_INDEX,
  INDIAN_FIVE_ARM_TRACK_LENGTH,
} from "@natural-ludo/game-engine/client";
import type { Cell } from "./geometry";

/** Board units. Cell centers live in [0, SIZE). */
export const FIVE_ARM_SIZE = 22;
export const FIVE_ARM_PAD = 0.25;
export const FIVE_ARM_CX = FIVE_ARM_SIZE / 2;
export const FIVE_ARM_CY = FIVE_ARM_SIZE / 2;

const TRACK_RADIUS = 7.15;
const HOME_OUTER = 6.05;
const HOME_INNER = 2.42;
const FINISH_RADIUS = 1.58;
const YARD_RADIUS = 8.82;
const YARD_SPAN = 1.05;

export const FIVE_ARM_COLORS = INDIAN_FIVE_ARM_COLORS;
export const FIVE_ARM_SAFE_INDICES = INDIAN_FIVE_ARM_SAFE_INDICES;
export const FIVE_ARM_START_INDEX = INDIAN_FIVE_ARM_START_INDEX;

/** Green at the top; clockwise matches the engine: red → green → yellow → blue → orange. */
export function fiveArmAngle(colorIndex: number): number {
  return -Math.PI / 2 - (2 * Math.PI) / 5 + colorIndex * ((2 * Math.PI) / 5);
}

export function fiveArmVertex(colorIndex: number, radius = TRACK_RADIUS): { x: number; y: number } {
  const theta = fiveArmAngle(colorIndex);
  return {
    x: FIVE_ARM_CX + Math.cos(theta) * radius,
    y: FIVE_ARM_CY + Math.sin(theta) * radius,
  };
}

function lerp(a: { x: number; y: number }, b: { x: number; y: number }, t: number): { x: number; y: number } {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function toCell(point: { x: number; y: number }): Cell {
  return { x: point.x - 0.5, y: point.y - 0.5 };
}

function edgePoints(colorIndex: number): { from: { x: number; y: number }; to: { x: number; y: number } } {
  return {
    from: fiveArmVertex(colorIndex),
    to: fiveArmVertex((colorIndex + 1) % 5),
  };
}

function buildTrackCenters(): { x: number; y: number }[] {
  const centers: { x: number; y: number }[] = [];
  for (let arm = 0; arm < 5; arm += 1) {
    const { from, to } = edgePoints(arm);
    for (let k = 0; k < 13; k += 1) {
      centers.push(lerp(from, to, (k + 0.5) / 13));
    }
  }
  return centers;
}

const TRACK_CENTERS = buildTrackCenters();

export const FIVE_ARM_TRACK_CELLS: readonly Cell[] = TRACK_CENTERS.map(toCell);

export const FIVE_ARM_TRACK_ANGLES: readonly number[] = FIVE_ARM_COLORS.flatMap((_, arm) => {
  const { from, to } = edgePoints(arm);
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  return Array.from({ length: 13 }, () => angle);
});

function homeCenters(colorIndex: number): { x: number; y: number }[] {
  const theta = fiveArmAngle(colorIndex);
  const cells: { x: number; y: number }[] = [];
  for (let i = 0; i < 5; i += 1) {
    const t = i / 4;
    const radius = HOME_OUTER + (HOME_INNER - HOME_OUTER) * t;
    cells.push({
      x: FIVE_ARM_CX + Math.cos(theta) * radius,
      y: FIVE_ARM_CY + Math.sin(theta) * radius,
    });
  }
  return cells;
}

export const FIVE_ARM_HOME_COLUMNS: Record<string, Cell[]> = Object.fromEntries(
  FIVE_ARM_COLORS.map((color, index) => [color, homeCenters(index).map(toCell)]),
);

function yardSlotCenters(colorIndex: number): { x: number; y: number }[] {
  const theta = fiveArmAngle(colorIndex);
  const ur = { x: Math.cos(theta), y: Math.sin(theta) };
  const ut = { x: -ur.y, y: ur.x };
  const origin = {
    x: FIVE_ARM_CX + ur.x * YARD_RADIUS,
    y: FIVE_ARM_CY + ur.y * YARD_RADIUS,
  };
  const offsets = [
    { u: -1, r: -1 },
    { u: 1, r: -1 },
    { u: -1, r: 1 },
    { u: 1, r: 1 },
  ];
  return offsets.map((offset) => ({
    x: origin.x + ut.x * offset.u * YARD_SPAN + ur.x * offset.r * YARD_SPAN,
    y: origin.y + ut.y * offset.u * YARD_SPAN + ur.y * offset.r * YARD_SPAN,
  }));
}

export const FIVE_ARM_YARD_SLOTS: Record<string, Cell[]> = Object.fromEntries(
  FIVE_ARM_COLORS.map((color, index) => [color, yardSlotCenters(index).map(toCell)]),
);

export const FIVE_ARM_YARD_CENTERS: Record<string, { x: number; y: number }> = Object.fromEntries(
  FIVE_ARM_COLORS.map((color, index) => {
    const theta = fiveArmAngle(index);
    return [
      color,
      {
        x: FIVE_ARM_CX + Math.cos(theta) * YARD_RADIUS,
        y: FIVE_ARM_CY + Math.sin(theta) * YARD_RADIUS,
      },
    ];
  }),
);

export const FIVE_ARM_YARD_ANGLES: Record<string, number> = Object.fromEntries(
  FIVE_ARM_COLORS.map((color, index) => [color, (fiveArmAngle(index) * 180) / Math.PI]),
);

export function fiveArmFinishCell(color: Color): Cell {
  const index = FIVE_ARM_COLORS.indexOf(color as (typeof FIVE_ARM_COLORS)[number]);
  const theta = fiveArmAngle(index < 0 ? 0 : index);
  return toCell({
    x: FIVE_ARM_CX + Math.cos(theta) * FINISH_RADIUS,
    y: FIVE_ARM_CY + Math.sin(theta) * FINISH_RADIUS,
  });
}

export function fiveArmPositionToCell(position: Position): Cell | null {
  switch (position.kind) {
    case "track":
      return FIVE_ARM_TRACK_CELLS[position.index] ?? null;
    case "homeColumn":
      return FIVE_ARM_HOME_COLUMNS[position.color]?.[position.index] ?? null;
    case "yard":
      return FIVE_ARM_YARD_SLOTS[position.color]?.[position.slot] ?? null;
    case "finished":
      return fiveArmFinishCell(position.color);
  }
}

export function fiveArmYardChip(color: string): { x: number; y: number; width: number } {
  const center = FIVE_ARM_YARD_CENTERS[color] ?? { x: FIVE_ARM_CX, y: FIVE_ARM_CY };
  const towardCenterX = FIVE_ARM_CX - center.x;
  const towardCenterY = FIVE_ARM_CY - center.y;
  const length = Math.hypot(towardCenterX, towardCenterY) || 1;
  const pulled = {
    x: center.x + (towardCenterX / length) * 0.45,
    y: center.y + (towardCenterY / length) * 0.45,
  };
  return { x: pulled.x - 1.35, y: pulled.y - 1.15, width: 2.7 };
}

export function trackCenter(index: number): { x: number; y: number } | null {
  return TRACK_CENTERS[index] ?? null;
}

export const FIVE_ARM_TRACK_LENGTH = INDIAN_FIVE_ARM_TRACK_LENGTH;

/** Development-only labels. Keep false for production builds. */
export const SHOW_FIVE_ARM_TRACK_INDICES = false;
