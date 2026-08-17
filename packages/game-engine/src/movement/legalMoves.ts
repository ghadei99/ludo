import { buildMovePath, pathDestination } from "../movement/pathBuilder.js";
import { capturableGotiIdsAt, destinationBlockedByOpponentGroup } from "../capture/capture.js";
import type { DiceFace, GameState, LegalMove } from "../state/types.js";

export function getLegalMoves(state: GameState, dice: DiceFace): LegalMove[] {
  const player = state.players[state.currentPlayerIndex];
  if (!player) {
    return [];
  }
  const moves: LegalMove[] = [];
  for (const goti of state.gotis) {
    if (goti.color !== player.color) {
      continue;
    }
    const path = buildMovePath(goti.position, dice, goti.color, state.board, state.ruleset);
    if (path === null || path.length === 0) {
      continue;
    }
    const destination = pathDestination(path);
    if (!destination) {
      continue;
    }
    if (destinationBlockedByOpponentGroup(state, destination, goti.color)) {
      continue;
    }
    moves.push({
      gotiId: goti.id,
      dice,
      path,
      capturesGotiIds: capturableGotiIdsAt(state, destination, goti.color),
      entersBoard: goti.position.kind === "yard",
      finishes: destination.kind === "finished",
    });
  }
  return moves;
}

export function getLegalGotiIds(state: GameState, dice: DiceFace): string[] {
  return getLegalMoves(state, dice).map((move) => move.gotiId);
}
