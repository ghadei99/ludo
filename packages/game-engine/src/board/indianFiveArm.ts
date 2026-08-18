import type { BoardConfig, Color } from "../state/types.js";

export const INDIAN_FIVE_ARM_COLORS = ["red", "green", "yellow", "blue", "orange"] as const;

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
 * Starts (arm origins, safe):
 *   red 0, green 13, yellow 26, blue 39, orange 52
 *
 * Home-entry (last shared cell before that colour's private column):
 *   red 64, green 12, yellow 25, blue 38, orange 51
 *
 * Stars (safe), 8 cells after each start:
 *   8, 21, 34, 47, 60
 *
 * Path for every colour (identical length):
 *   yard --6--> start --64 track steps--> last track --> home[0..4] --> finished
 *
 * Capture uses shared track index equality, same as 4-player.
 */
export const INDIAN_FIVE_ARM_START_INDEX: Readonly<Record<(typeof INDIAN_FIVE_ARM_COLORS)[number], number>> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
  orange: 52,
};

function lastTrackFor(start: number): number {
  return (start - 1 + INDIAN_FIVE_ARM_TRACK_LENGTH) % INDIAN_FIVE_ARM_TRACK_LENGTH;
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
      "Pentagonal Indian Ludo: five 13-cell arms (65-square track), 5-cell private home columns, start+star safes. Same Natural Ludo rules as the four-arm board.",
  };
}
