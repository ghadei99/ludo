"use client";

import type { LocalRoll } from "../local/rollHistory";

const RULES = [
  "2–6 players share one device. Four gotis each.",
  "A 6 is required to leave the yard.",
  "A valid 6 grants an extra roll. A capture also grants an extra roll.",
  "A third consecutive 6 is cancelled and the turn ends.",
  "Finish requires an exact count.",
  "Start squares and star squares are safe.",
  "Two or more same-color gotis on a square form a protected group. Opponents may pass through but may not land there or capture the group.",
  "There is no auto-choice when more than one goti can move.",
  "First to finish all four gotis is first place. 3–4 player games continue for remaining ranks.",
];

type Props = {
  open: "rules" | "history" | null;
  history: readonly LocalRoll[];
  names: Record<string, string>;
  onClose: () => void;
};

export function TableSheets({ open, history, names, onClose }: Props) {
  if (!open) {
    return null;
  }
  return (
    <div className="sheet" role="dialog" aria-modal="true">
      <div className="sheet-card">
        <h2>{open === "rules" ? "Natural Ludo rules" : "Roll history"}</h2>
        {open === "rules" ? (
          <ol className="rules-list">
            {RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
        ) : history.length === 0 ? (
          <p>No rolls yet this game.</p>
        ) : (
          <ol className="history-list">
            {history.map((roll, index) => (
              <li key={`${roll.turnNumber}-${index}`}>
                <span>Turn {roll.turnNumber}</span>
                <strong>{names[roll.color] ?? roll.color}</strong>
                <em>{roll.result}</em>
              </li>
            ))}
          </ol>
        )}
        <button type="button" className="primary" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
