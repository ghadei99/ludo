import type { DiceFace } from "../state/types.js";
import { randomInt } from "node:crypto";

/**
 * Authoritative six-sided dice roll.
 *
 * This function MUST remain free of game-state arguments.
 * The only reason a face is returned is that the CSPRNG produced it.
 */
export function rollD6(): DiceFace {
  return randomInt(1, 7) as DiceFace;
}

export const DICE_ENTROPY_SOURCE = "node:crypto.randomInt" as const;
