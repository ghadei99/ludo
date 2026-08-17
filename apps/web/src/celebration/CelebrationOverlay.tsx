"use client";

import { useEffect, type ReactNode } from "react";
import type { RankingEntry } from "@natural-ludo/game-engine/client";
import { placeLabel, type Celebration } from "./queue";
import { Fireworks } from "./Fireworks";

type Props = {
  celebration: Celebration | null;
  names: Record<string, string>;
  ranking: readonly RankingEntry[];
  onSkip: () => void;
  finalActions?: ReactNode;
  passTo?: string | null;
};

export function CelebrationOverlay({
  celebration,
  names,
  ranking,
  onSkip,
  finalActions,
  passTo,
}: Props) {
  useEffect(() => {
    if (!celebration) {
      return;
    }
    if (celebration.kind === "final" && finalActions) {
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ms = celebration.kind === "final" ? (reduced ? 4000 : 7000) : reduced ? 2400 : 4200;
    const timer = window.setTimeout(onSkip, ms);
    return () => window.clearTimeout(timer);
  }, [celebration, onSkip, finalActions]);

  if (!celebration) {
    return null;
  }

  const rows = celebration.kind === "final" ? celebration.ranking : ranking;

  return (
    <div
      className={`celebration ${celebration.kind === "final" ? "is-final" : ""}`}
      role="dialog"
      aria-live="polite"
      aria-label="Celebration"
    >
      <Fireworks active={celebration.kind === "final"} />
      <div className="celebration-card">
        {celebration.kind === "player" ? (
          <>
            <p className="celebration-kicker">All four home</p>
            <h2>{names[celebration.color] ?? celebration.color}</h2>
            <p>{placeLabel(celebration.place)} place. The board stays in view.</p>
            {passTo ? <p className="celebration-pass">Pass the iPad to {passTo}</p> : null}
          </>
        ) : (
          <>
            <p className="celebration-kicker">Game complete</p>
            <h2>{names[rows[0]?.color ?? ""] ?? "Final ranking"}</h2>
            <p>A family round well played.</p>
          </>
        )}
        <ol className="ranking-list">
          {rows.map((entry) => (
            <li key={entry.color}>
              <span>{placeLabel(entry.place)}</span>
              <strong>{names[entry.color] ?? entry.color}</strong>
            </li>
          ))}
        </ol>
        {celebration.kind === "final" && finalActions ? (
          <div className="final-actions">{finalActions}</div>
        ) : (
          <button type="button" className="primary" onClick={onSkip}>
            Continue
          </button>
        )}
      </div>
    </div>
  );
}
