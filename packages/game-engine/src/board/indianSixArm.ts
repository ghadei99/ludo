import type { BoardConfig } from "../state/types.js";

export const INDIAN_SIX_ARM_COLORS = ["yellow", "purple", "red", "green", "orange", "blue"] as const;
export const INDIAN_SIX_ARM_TRACK_LENGTH = 78;
export const INDIAN_SIX_ARM_HOME_COLUMN_LENGTH = 5;
// Physical arms clockwise from the top: orange, blue, yellow, purple, red, green.
export const INDIAN_SIX_ARM_START_INDEX = Object.freeze({ orange: 0, blue: 13, yellow: 26, purple: 39, red: 52, green: 65 });
export const INDIAN_SIX_ARM_LAST_TRACK_INDEX = Object.freeze({ orange: 76, blue: 11, yellow: 24, purple: 37, red: 50, green: 63 });
export const INDIAN_SIX_ARM_SAFE_INDICES = INDIAN_SIX_ARM_COLORS.flatMap((color) => {
  const start = INDIAN_SIX_ARM_START_INDEX[color];
  return [start, (start + 8) % INDIAN_SIX_ARM_TRACK_LENGTH];
});

export function createIndianSixArmBoard(): BoardConfig {
  return {
    id: "indian-six-arm-6p", playerCount: 6, colors: [...INDIAN_SIX_ARM_COLORS],
    trackLength: INDIAN_SIX_ARM_TRACK_LENGTH, homeColumnLength: INDIAN_SIX_ARM_HOME_COLUMN_LENGTH,
    startIndex: { ...INDIAN_SIX_ARM_START_INDEX }, lastTrackIndex: { ...INDIAN_SIX_ARM_LAST_TRACK_INDEX },
    safeTrackIndices: [...INDIAN_SIX_ARM_SAFE_INDICES], geometryStatus: "finalized",
    notes: "Hexagonal six-player board with triangular yards, six 13-cell arms, private five-cell home lanes, and pre-corner home turns.",
  };
}
