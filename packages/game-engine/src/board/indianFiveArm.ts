import type { BoardConfig, Color } from "../state/types.js";

export const INDIAN_FIVE_ARM_COLORS = ["blue", "red", "green", "yellow", "orange"] as const;

/** Each pentagonal arm matches the 13-cell Indian four-arm arm length. */
export const INDIAN_FIVE_ARM_CELLS_PER_ARM = 13;
export const INDIAN_FIVE_ARM_TRACK_LENGTH = INDIAN_FIVE_ARM_COLORS.length * INDIAN_FIVE_ARM_CELLS_PER_ARM;
export const INDIAN_FIVE_ARM_HOME_COLUMN_LENGTH = 5;
export const INDIAN_FIVE_ARM_STAR_OFFSET = 8;

/**
 * Official 5-player Natural Ludo geometry.
 *
 * Shared track: 65 cells, indices 0..64, travel increasing (clockwise).
 * Five arms of 13 cells: [0–12], [13–25], [26–38], [39–51], [52–64].
 *
 * Physical arms clockwise from the top:
 *   yellow 0, orange 13, blue 26, red 39, green 52
 *
 * The owner turns home from the middle outer cell, before the following
 * shared corner cell, matching the four-arm board.
 *
 * Stars (safe), 8 cells after each start:
 *   8, 21, 34, 47, 60
 *
 * Path for every colour (identical length):
 *   yard --6--> start --63 track steps--> last track --> home[0..4] --> finished
 *
 * Capture uses shared track index equality, same as 4-player.
 */
export const INDIAN_FIVE_ARM_START_INDEX: Readonly<Record<(typeof INDIAN_FIVE_ARM_COLORS)[number], number>> = {
  yellow: 0,
  orange: 13,
  blue: 26,
  red: 39,
  green: 52,
};

function lastTrackFor(start: number): number {
  return (start - 2 + INDIAN_FIVE_ARM_TRACK_LENGTH) % INDIAN_FIVE_ARM_TRACK_LENGTH;
}

export const INDIAN_FIVE_ARM_LAST_TRACK_INDEX: Readonly<Record<(typeof INDIAN_FIVE_ARM_COLORS)[number], number>> = {
  red: lastTrackFor(INDIAN_FIVE_ARM_START_INDEX.red),
  green: lastTrackFor(INDIAN_FIVE_ARM_START_INDEX.green),
  yellow: lastTrackFor(INDIAN_FIVE_ARM_START_INDEX.yellow),
  blue: lastTrackFor(INDIAN_FIVE_ARM_START_INDEX.blue),
  orange: lastTrackFor(INDIAN_FIVE_ARM_START_INDEX.orange),
};

export const INDIAN_FIVE_ARM_SAFE_INDICES: readonly number[] = INDIAN_FIVE_ARM_COLORS.flatMap((color) => {
  const start = INDIAN_FIVE_ARM_START_INDEX[color];
  return [start, (start + INDIAN_FIVE_ARM_STAR_OFFSET) % INDIAN_FIVE_ARM_TRACK_LENGTH];
});

export function createIndianFiveArmBoard(): BoardConfig {
  const startIndex: Record<string, number> = { ...INDIAN_FIVE_ARM_START_INDEX };
  const lastTrackIndex: Record<string, number> = { ...INDIAN_FIVE_ARM_LAST_TRACK_INDEX };
  return {
    id: "indian-five-arm-5p",
    playerCount: 5,
    colors: [...INDIAN_FIVE_ARM_COLORS],
    trackLength: INDIAN_FIVE_ARM_TRACK_LENGTH,
    homeColumnLength: INDIAN_FIVE_ARM_HOME_COLUMN_LENGTH,
    startIndex,
    lastTrackIndex,
    safeTrackIndices: INDIAN_FIVE_ARM_SAFE_INDICES,
    geometryStatus: "finalized",
    notes:
      "Pentagonal Indian Ludo matching the supplied five-player board: five 13-cell arms, triangular yards, 5-cell private home columns, and pre-corner home turns.",
  };
}
