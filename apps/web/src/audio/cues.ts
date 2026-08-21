import type { GameEvent } from "@natural-ludo/game-engine/client";

export type AudioCue =
  | "dice"
  | "movement"
  | "step"
  | "land"
  | "stack"
  | "star"
  | "homeColumn"
  | "gotiHome"
  | "capture"
  | "specialSix"
  | "sixCancelled"
  | "victory"
  | "completion";

/** Maps authoritative events to sounds. Never feeds back into game logic. */
export function cuesFromEvents(events: readonly GameEvent[]): AudioCue[] {
  const cues: AudioCue[] = [];
  for (const event of events) {
    if (event.type === "DICE_ROLLED") {
      cues.push("dice");
      if (event.result === 6) {
        cues.push("specialSix");
      }
    }
    if (event.type === "GOTI_MOVED" || event.type === "GOTI_ENTERED_BOARD") {
      cues.push("movement");
    }
    if (event.type === "GOTI_CAPTURED") {
      cues.push("capture");
    }
    if (event.type === "GOTI_FINISHED") {
      cues.push("gotiHome");
    }
    if (event.type === "THIRD_SIX_VOIDED") {
      cues.push("sixCancelled");
    }
    if (event.type === "PLAYER_FINISHED" && !event.automatic) {
      cues.push("victory");
    }
    if (event.type === "GAME_COMPLETED") {
      cues.push("completion");
    }
  }
  return cues;
}

/** Dice / extra-six fire immediately. Motion and celebrations are timed by the UI. */
export function immediateCues(cues: readonly AudioCue[]): AudioCue[] {
  return cues.filter((cue) => cue === "dice" || cue === "specialSix" || cue === "sixCancelled");
}
