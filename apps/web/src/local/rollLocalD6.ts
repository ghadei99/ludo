import type { DiceFace } from "@natural-ludo/game-engine/client";

/**
 * Local pass-and-play dice. Zero arguments. No game state.
 * Uses the Web Crypto CSPRNG. Independent of the server dice module.
 */
export function rollLocalD6(): DiceFace {
  const bytes = new Uint8Array(1);
  const maxUnbiased = 252;
  let value = 255;
  while (value >= maxUnbiased) {
    crypto.getRandomValues(bytes);
    value = bytes[0] ?? 255;
  }
  return ((value % 6) + 1) as DiceFace;
}
