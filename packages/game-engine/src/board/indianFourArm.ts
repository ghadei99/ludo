import type { BoardConfig, Color } from "../state/types.js";
import { createIndianFiveArmBoard } from "./indianFiveArm.js";
import { createIndianSixArmBoard } from "./indianSixArm.js";

export const INDIAN_FOUR_ARM_COLORS = ["red", "green", "yellow", "blue"] as const;

const TRACK_LENGTH = 52;
const HOME_COLUMN_LENGTH = 5;

const START_INDEX: Record<(typeof INDIAN_FOUR_ARM_COLORS)[number], number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

function lastTrackFor(start: number): number {
  // The owner turns into the private lane from the middle square of the
  // three-cell outer row. The following corner square remains shared track for
  // opponents travelling around the board.
  return (start - 2 + TRACK_LENGTH) % TRACK_LENGTH;
}

const STAR_OFFSET = 8;

export const INDIAN_FOUR_ARM_SAFE_INDICES: readonly number[] = [
  START_INDEX.red,
  START_INDEX.green,
  START_INDEX.yellow,
  START_INDEX.blue,
  (START_INDEX.red + STAR_OFFSET) % TRACK_LENGTH,
  (START_INDEX.green + STAR_OFFSET) % TRACK_LENGTH,
  (START_INDEX.yellow + STAR_OFFSET) % TRACK_LENGTH,
  (START_INDEX.blue + STAR_OFFSET) % TRACK_LENGTH,
];

export type FourArmPlayerCount = 2 | 3 | 4;
export type SupportedIndianPlayerCount = 2 | 3 | 4 | 5 | 6;

const COLORS_BY_COUNT: Record<SupportedIndianPlayerCount, Color[]> = {
  2: ["red", "yellow"],
  3: ["red", "green", "yellow"],
  4: ["red", "green", "yellow", "blue"],
  5: ["blue", "red", "green", "yellow", "orange"],
  6: ["yellow", "purple", "red", "green", "orange", "blue"],
};

export function colorsForIndianPlayerCount(playerCount: SupportedIndianPlayerCount): Color[] {
  return [...COLORS_BY_COUNT[playerCount]];
}

export function createIndianFourArmBoard(playerCount: FourArmPlayerCount): BoardConfig {
  const colors = colorsForIndianPlayerCount(playerCount);
  const startIndex: Record<string, number> = {};
  const lastTrackIndex: Record<string, number> = {};
  for (const color of colors) {
    const typed = color as (typeof INDIAN_FOUR_ARM_COLORS)[number];
    startIndex[color] = START_INDEX[typed];
    lastTrackIndex[color] = lastTrackFor(START_INDEX[typed]);
  }
  return {
    id: `indian-four-arm-${playerCount}p`,
    playerCount,
    colors,
    trackLength: TRACK_LENGTH,
    homeColumnLength: HOME_COLUMN_LENGTH,
    startIndex,
    lastTrackIndex,
    safeTrackIndices: INDIAN_FOUR_ARM_SAFE_INDICES,
    geometryStatus: "finalized",
    notes: "Standard 52-square Indian Ludo four-arm board. 2- and 3-player games use a subset of the four colors.",
  };
}

export function getDefaultBoardConfig(playerCount: number): BoardConfig {
  if (playerCount === 2 || playerCount === 3 || playerCount === 4) {
    return createIndianFourArmBoard(playerCount);
  }
  if (playerCount === 5) {
    return createIndianFiveArmBoard();
  }
  if (playerCount === 6) {
    return createIndianSixArmBoard();
  }
  throw Object.assign(new Error(geometryNotFinalizedMessage(playerCount)), {
    code: "GEOMETRY_NOT_FINALIZED" as const,
  });
}

export function geometryNotFinalizedMessage(playerCount: number): string {
  return `Indian Ludo board geometry for ${playerCount} players is not finalized. Do not invent a 6-player layout. Supply an explicit BoardConfig only for tests, marked placeholder_for_tests_only.`;
}

/**
 * Synthetic board used only to prove the engine is not hardcoded to a player count.
 * This is NOT an official Indian 6-player layout.
 */
export function createPlaceholderBoardForTests(playerCount: 6): BoardConfig {
  const colors = ["red", "green", "yellow", "blue", "orange", "purple"].slice(0, playerCount);
  const startIndex: Record<string, number> = {};
  const lastTrackIndex: Record<string, number> = {};
  const trackLength = playerCount * 13;
  const safe: number[] = [];
  for (let i = 0; i < playerCount; i += 1) {
    const color = colors[i];
    if (color === undefined) {
      continue;
    }
    const start = i * 13;
    startIndex[color] = start;
    lastTrackIndex[color] = (start - 1 + trackLength) % trackLength;
    safe.push(start, (start + 8) % trackLength);
  }
  return {
    id: `placeholder-${playerCount}p-not-indian-official`,
    playerCount,
    colors,
    trackLength,
    homeColumnLength: 5,
    startIndex,
    lastTrackIndex,
    safeTrackIndices: safe,
    geometryStatus: "placeholder_for_tests_only",
    notes: "TODO: finalize real 6-player Indian Ludo geometry before UI. This layout exists only so the engine can be tested as configuration-driven.",
  };
}

export function assertBoardMatchesPlayerCount(board: BoardConfig, playerCount: number): void {
  if (board.playerCount !== playerCount) {
    throw new Error(`Board playerCount ${board.playerCount} does not match game playerCount ${playerCount}`);
  }
  if (board.colors.length !== playerCount) {
    throw new Error("Board colors length must equal playerCount");
  }
}
