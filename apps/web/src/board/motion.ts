import type { GameEvent, Position } from "@natural-ludo/game-engine/client";
import { lerpCell, positionToCell, type Cell } from "./geometry";

export type MotionKind = "move" | "enter" | "home-column" | "finish" | "capture-return";

export type MotionClip = {
  gotiId: string;
  path: Position[];
  kind: MotionKind;
};

export function clipsFromEvents(events: readonly GameEvent[]): MotionClip[] {
  const clips: MotionClip[] = [];
  for (const event of events) {
    if (event.type === "GOTI_ENTERED_BOARD") {
      clips.push({ gotiId: event.gotiId, path: event.path, kind: "enter" });
    }
    if (event.type === "GOTI_MOVED") {
      const dest = event.path[event.path.length - 1];
      const kind: MotionKind =
        dest?.kind === "finished" ? "finish" : dest?.kind === "homeColumn" ? "home-column" : "move";
      clips.push({ gotiId: event.gotiId, path: event.path, kind });
    }
    if (event.type === "GOTI_CAPTURED") {
      clips.push({ gotiId: event.capturedGotiId, path: [event.returnedTo], kind: "capture-return" });
    }
  }
  return clips;
}

export function displayCellsForClip(
  from: Cell,
  clip: MotionClip,
  toCell: (position: Position) => Cell | null = positionToCell,
): Cell[] {
  const mapped = clip.path
    .map((position) => toCell(position))
    .filter((cell): cell is Cell => cell !== null);

  if (clip.kind === "capture-return") {
    const dest = mapped[0] ?? from;
    return [from, lerpCell(from, dest, 0.35), lerpCell(from, dest, 0.7), dest];
  }

  const steps: Cell[] = [from];
  for (const cell of mapped) {
    const last = steps[steps.length - 1];
    if (!last || last.x !== cell.x || last.y !== cell.y) {
      steps.push(cell);
    }
  }
  return steps;
}
