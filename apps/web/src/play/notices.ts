import type { GameEvent } from "@natural-ludo/game-engine/client";

export type PlayNotice = {
  id: string;
  text: string;
  tone: "turn" | "extra" | "void" | "pass";
};

export function noticeFromEvents(events: readonly GameEvent[], _names: Record<string, string>): PlayNotice | null {
  const cancelled = events.find((event) => event.type === "THIRD_SIX_VOIDED");
  if (cancelled?.type === "THIRD_SIX_VOIDED") {
    const rolled = events.find((event) => event.type === "DICE_ROLLED");
    const suffix = rolled?.type === "DICE_ROLLED" ? ` — play ${rolled.result}` : "";
    return {
      id: "void",
      text: `${cancelled.sixCount} sixes cancelled${suffix}`,
      tone: "void",
    };
  }
  if (events.some((event) => event.type === "EXTRA_TURN_GRANTED")) {
    return { id: "extra", text: "Extra roll", tone: "extra" };
  }
  const moved = events.some((event) => event.type === "GOTI_MOVED" || event.type === "GOTI_ENTERED_BOARD");
  const rolled = events.some((event) => event.type === "DICE_ROLLED");
  const changed = events.find((event) => event.type === "TURN_CHANGED");
  if (rolled && !moved && changed && changed.type === "TURN_CHANGED") {
    return { id: "nomove", text: "No legal move", tone: "void" };
  }
  return null;
}
