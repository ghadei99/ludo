import type { GameEvent } from "@natural-ludo/game-engine/client";

export type LocalHandoff =
  | { kind: "extra"; reason: "six" | "capture" | "six_and_capture" }
  | { kind: "pass"; fromColor: string; toColor: string }
  | { kind: "complete" };

export function handoffFromEvents(events: readonly GameEvent[]): LocalHandoff | null {
  if (events.some((event) => event.type === "GAME_COMPLETED")) {
    return { kind: "complete" };
  }
  const extra = events.find((event) => event.type === "EXTRA_TURN_GRANTED");
  if (extra && extra.type === "EXTRA_TURN_GRANTED") {
    return { kind: "extra", reason: extra.reason };
  }
  const changed = events.find((event) => event.type === "TURN_CHANGED");
  if (changed && changed.type === "TURN_CHANGED") {
    return { kind: "pass", fromColor: changed.fromColor, toColor: changed.toColor };
  }
  return null;
}
