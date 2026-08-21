import type { BoardConfig, Position } from "@natural-ludo/game-engine/client";
import {
  FINISH_CELL,
  TRACK_CELLS,
  positionToCell as fourArmPositionToCell,
  yardBounds,
  type Cell,
} from "./geometry";
import { createRadialGeometry, type RadialGeometry } from "./radialGeometry";

export type BoardKind = "four-arm" | "radial";

export type VisualBoardMap = {
  kind: BoardKind;
  size: number;
  pad: number;
  positionToCell: (position: Position) => Cell | null;
  yardChip: (color: string) => { x: number; y: number; width: number };
  fallbackCell: Cell;
  radial?: RadialGeometry;
};

const FOUR_ARM: VisualBoardMap = {
  kind: "four-arm",
  size: 15,
  pad: 0.2,
  positionToCell: fourArmPositionToCell,
  yardChip: (color) => ({ ...yardBounds(color), width: 6 }),
  fallbackCell: FINISH_CELL,
};

export function visualMapForBoard(board: BoardConfig | null | undefined): VisualBoardMap {
  if (board && (board.colors.length === 5 || board.colors.length === 6)) {
    const radial = createRadialGeometry(board);
    return {
      kind: "radial", size: radial.size, pad: radial.pad, radial,
      positionToCell: radial.positionToCell, yardChip: radial.yardChip,
      fallbackCell: { x: radial.size / 2 - .5, y: radial.size / 2 - .5 },
    };
  }
  return FOUR_ARM;
}

export function boardPercent(coord: number, map: VisualBoardMap): number {
  return ((coord + map.pad) / (map.size + map.pad * 2)) * 100;
}
