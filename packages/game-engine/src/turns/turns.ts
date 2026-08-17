import { isRanked } from "../victory/victory.js";
import type { GameState } from "../state/types.js";

export function currentPlayer(state: GameState) {
  const player = state.players[state.currentPlayerIndex];
  if (!player) {
    throw new Error("Invalid currentPlayerIndex");
  }
  return player;
}

export function nextPlayerIndex(state: GameState): number {
  const count = state.players.length;
  for (let step = 1; step <= count; step += 1) {
    const index = (state.currentPlayerIndex + step) % count;
    const color = state.players[index]?.color;
    if (color && !isRanked(state, color)) {
      return index;
    }
  }
  return state.currentPlayerIndex;
}
