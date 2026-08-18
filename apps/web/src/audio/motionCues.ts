import { INDIAN_FOUR_ARM_SAFE_INDICES, INDIAN_FIVE_ARM_SAFE_INDICES } from "@natural-ludo/game-engine/client";
import type { Goti } from "@natural-ludo/game-engine/client";
import type { MotionClip } from "../board/motion";
import type { AudioCue } from "./cues";

export function landingCueForClip(clip: MotionClip, gotis: readonly Goti[]): AudioCue {
  if (clip.kind === "capture-return") {
    return "capture";
  }
  if (clip.kind === "finish") {
    return "gotiHome";
  }
  if (clip.kind === "home-column") {
    const dest = clip.path[clip.path.length - 1];
    if (dest?.kind === "finished") {
      return "gotiHome";
    }
    return "homeColumn";
  }
  const dest = clip.path[clip.path.length - 1];
  if (!dest) {
    return "land";
  }
  if (dest.kind === "finished") {
    return "gotiHome";
  }
  if (dest.kind === "homeColumn") {
    return "homeColumn";
  }
  if (dest.kind === "track") {
    if (INDIAN_FOUR_ARM_SAFE_INDICES.includes(dest.index) || INDIAN_FIVE_ARM_SAFE_INDICES.includes(dest.index)) {
      return "star";
    }
    const mover = gotis.find((goti) => goti.id === clip.gotiId);
    const sameColorHere = gotis.filter(
      (goti) =>
        goti.color === mover?.color &&
        goti.position.kind === "track" &&
        goti.position.index === dest.index,
    );
    if (sameColorHere.length >= 2) {
      return "stack";
    }
  }
  return "land";
}
