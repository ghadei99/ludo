import type { GameEvent, RankingEntry } from "@natural-ludo/game-engine/client";

export type Celebration =
  | { kind: "player"; color: string; place: number }
  | { kind: "final"; ranking: readonly RankingEntry[] };

export function celebrationsFromEvents(events: readonly GameEvent[]): Celebration[] {
  const queue: Celebration[] = [];
  for (const event of events) {
    if (event.type === "PLAYER_FINISHED" && !event.automatic) {
      queue.push({ kind: "player", color: event.color, place: event.place });
    }
    if (event.type === "GAME_COMPLETED") {
      queue.push({ kind: "final", ranking: event.ranking });
    }
  }
  return queue;
}

export function placeLabel(place: number): string {
  if (place === 1) {
    return "1st";
  }
  if (place === 2) {
    return "2nd";
  }
  if (place === 3) {
    return "3rd";
  }
  return `${place}th`;
}
