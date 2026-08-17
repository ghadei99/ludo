import type { Color, GameEvent, GameState, RankingEntry } from "../state/types.js";

export function finishedGotiCount(state: GameState, color: Color): number {
  return state.gotis.filter((goti) => goti.color === color && goti.position.kind === "finished").length;
}

export function hasWon(state: GameState, color: Color): boolean {
  return finishedGotiCount(state, color) >= state.ruleset.gotisPerPlayer;
}

export function isRanked(state: GameState, color: Color): boolean {
  return state.ranking.some((entry) => entry.color === color);
}

export function visibleRanking(state: GameState): readonly RankingEntry[] {
  return [...state.ranking].sort((a, b) => a.place - b.place);
}

export function applyPlayerFinish(state: GameState, color: Color, events: GameEvent[]): GameState {
  if (isRanked(state, color) || !hasWon(state, color)) {
    return state;
  }
  const place = state.ranking.length + 1;
  let ranking: RankingEntry[] = [...state.ranking, { color, place, automatic: false }];
  events.push({ type: "PLAYER_FINISHED", color, place, automatic: false });
  if (place === 1) {
    events.push({ type: "PLAYER_WON", color });
  }

  const unfinished = state.players.filter((player) => !ranking.some((entry) => entry.color === player.color));
  if (unfinished.length === 1 && unfinished[0]) {
    const last = unfinished[0];
    const lastPlace = ranking.length + 1;
    ranking = [...ranking, { color: last.color, place: lastPlace, automatic: true }];
    events.push({ type: "PLAYER_FINISHED", color: last.color, place: lastPlace, automatic: true });
  }

  const next: GameState = {
    ...state,
    ranking,
    winnerColor: ranking.find((entry) => entry.place === 1)?.color ?? color,
  };

  if (ranking.length >= state.players.length) {
    return completeGame(next, events);
  }
  return next;
}

export function completeGame(state: GameState, events: GameEvent[]): GameState {
  events.push({
    type: "GAME_COMPLETED",
    winnerColor: state.winnerColor ?? state.ranking[0]?.color ?? currentFirst(state),
    ranking: state.ranking,
  });
  return {
    ...state,
    phase: "GAME_COMPLETE",
    status: "COMPLETED",
    currentDice: null,
    legalGotiIds: [],
  };
}

function currentFirst(state: GameState): Color {
  return state.players[0]?.color ?? "red";
}
