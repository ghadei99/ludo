import type { DiceFace } from "@natural-ludo/game-engine/client";

/** CSS cube rotations that show a known face. No randomness. */
export const DICE_FACE_TRANSFORM: Record<DiceFace, string> = {
  1: "rotateX(0deg) rotateY(0deg)",
  2: "rotateY(-90deg)",
  3: "rotateX(-90deg)",
  4: "rotateX(90deg)",
  5: "rotateY(90deg)",
  6: "rotateY(180deg)",
};

export const DICE_PIP_LAYOUT: Record<DiceFace, readonly [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 26],
    [72, 26],
    [28, 50],
    [72, 50],
    [28, 74],
    [72, 74],
  ],
};

export function isDiceFace(value: number): value is DiceFace {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5 || value === 6;
}
