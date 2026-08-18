import type { BoardConfig, Position } from "@natural-ludo/game-engine/client";
import {
  FINISH_CELL,
  TRACK_CELLS,
  positionToCell as fourArmPositionToCell,
  yardBounds,
  type Cell,
} from "./geometry";
import {
  FIVE_ARM_PAD,
  FIVE_ARM_SIZE,
  fiveArmPositionToCell,
  fiveArmYardChip,
} from "./fiveArmGeometry";

export type BoardKind = "four-arm" | "five-arm";

export type VisualBoardMap = {
  kind: BoardKind;
  size: number;
  pad: number;
  positionToCell: (position: Position) => Cell | null;
  yardChip: (color: string) => { x: number; y: number; width: number };
  fallbackCell: Cell;
};

const FOUR_ARM: VisualBoardMap = {
  kind: "four-arm",
  size: 15,
  pad: 0.2,
  positionToCell: fourArmPositionToCell,
  yardChip: (color) => ({ ...yardBounds(color), width: 6 }),
  fallbackCell: FINISH_CELL,
};

const FIVE_ARM: VisualBoardMap = {
  kind: "five-arm",
  size: FIVE_ARM_SIZE,
  pad: FIVE_ARM_PAD,
  positionToCell: fiveArmPositionToCell,
  yardChip: fiveArmYardChip,
  fallbackCell: { x: FIVE_ARM_SIZE / 2 - 0.5, y: FIVE_ARM_SIZE / 2 - 0.5 },
};

export function visualMapForBoard(board: Pick<BoardConfig, "trackLength" | "id"> | null | undefined): VisualBoardMap {
  if (board?.trackLength === 65 || board?.id === "indian-five-arm-5p") {
    return FIVE_ARM;
  }
  return FOUR_ARM;
}

export function boardPercent(coord: number, map: VisualBoardMap): number {
  return ((coord + map.pad) / (map.size + map.pad * 2)) * 100;
}
