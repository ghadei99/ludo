"use client";

import type { DiceFace } from "@natural-ludo/game-engine/client";
import { DICE_FACE_TRANSFORM, DICE_PIP_LAYOUT } from "./diceFaces";

type Props = {
  face: DiceFace | null;
  spinning: boolean;
  canRoll: boolean;
  hint: boolean;
  color?: string | null;
  onRoll: () => void;
};

function Face({ value }: { value: DiceFace }) {
  return (
    <div className={`die-face die-face-${value}`}>
      {DICE_PIP_LAYOUT[value].map(([x, y], index) => (
        <span key={index} className="pip" style={{ left: `${x}%`, top: `${y}%` }} />
      ))}
    </div>
  );
}

export function PhysicalDice({ face, spinning, canRoll, hint, color, onRoll }: Props) {
  const shown: DiceFace = face ?? 1;
  return (
    <button
      type="button"
      className={`die-control die-${color ?? "neutral"} ${canRoll ? "is-ready" : "is-idle"} ${spinning ? "is-busy" : ""}`}
      disabled={!canRoll}
      aria-label={canRoll ? "Tap to roll the dice" : face ? `Dice ${face}` : "Dice"}
      onClick={() => {
        if (canRoll) {
          onRoll();
        }
      }}
    >
      <span className="die-scene">
        <span
          className={`die-cube ${spinning ? "is-spinning" : ""}`}
          style={spinning ? undefined : { transform: DICE_FACE_TRANSFORM[shown] }}
        >
          <Face value={1} />
          <Face value={2} />
          <Face value={3} />
          <Face value={4} />
          <Face value={5} />
          <Face value={6} />
        </span>
      </span>
      {hint ? <span className="die-hint">TAP TO ROLL</span> : null}
    </button>
  );
}
