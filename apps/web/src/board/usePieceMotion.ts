"use client";

import { useEffect, useRef, useState } from "react";
import type { GameEvent, Goti, Position } from "@natural-ludo/game-engine/client";
import { positionToCell, type Cell } from "./geometry";
import { clipsFromEvents, displayCellsForClip } from "./motion";
import type { VisualBoardMap } from "./visualMap";
import { landingCueForClip } from "../audio/motionCues";
import { gameAudio } from "../audio/GameAudioManager";

const STEP_MS = 180;

function cellsFromGotis(
  gotis: readonly Goti[],
  toCell: (position: Position) => Cell | null,
): Record<string, Cell> {
  const next: Record<string, Cell> = {};
  for (const goti of gotis) {
    const cell = toCell(goti.position);
    if (cell) {
      next[goti.id] = cell;
    }
  }
  return next;
}

export function usePieceMotion(
  gotis: readonly Goti[],
  events: readonly GameEvent[],
  eventSeq: number,
  visual?: VisualBoardMap,
) {
  const toCell = visual?.positionToCell ?? positionToCell;
  const fallback = visual?.fallbackCell ?? { x: 7, y: 7 };
  const [cells, setCells] = useState<Record<string, Cell>>(() => cellsFromGotis(gotis, toCell));
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<Record<string, string>>({});
  const [stepping, setStepping] = useState<Cell | null>(null);
  const shownRef = useRef(cells);
  const gotisRef = useRef(gotis);
  gotisRef.current = gotis;

  useEffect(() => {
    shownRef.current = cells;
  }, [cells]);

  useEffect(() => {
    const clips = clipsFromEvents(events);
    if (eventSeq === 0 || clips.length === 0) {
      return;
    }

    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    setBusy(true);

    void (async () => {
      let current = { ...shownRef.current };
      for (const clip of clips) {
        const from = current[clip.gotiId] ?? toCell(clip.path[0]!) ?? fallback;
        const steps = displayCellsForClip(from, clip, toCell);
        const walk = reduced ? steps.slice(-1) : steps;
        for (let index = 0; index < walk.length; index += 1) {
          const step = walk[index]!;
          if (cancelled) {
            return;
          }
          current = { ...current, [clip.gotiId]: step };
          shownRef.current = current;
          setCells(current);
          setStepping(step);
          if (!reduced) {
            if (clip.kind === "capture-return") {
              if (index === 0) {
                gameAudio.playCue("capture");
              }
            } else if (index > 0 && index < walk.length - 1) {
              gameAudio.playCue("step");
            } else if (index === walk.length - 1) {
              gameAudio.playCue(landingCueForClip(clip, gotisRef.current));
            }
            await new Promise((resolve) => setTimeout(resolve, STEP_MS));
          }
        }
        if (reduced) {
          if (clip.kind === "capture-return") {
            gameAudio.playCue("capture");
          } else {
            gameAudio.playCue(landingCueForClip(clip, gotisRef.current));
          }
        }
        if (!cancelled) {
          setFlash({ [clip.gotiId]: clip.kind });
        }
      }
      if (!cancelled) {
        setCells(cellsFromGotis(gotisRef.current, toCell));
        setStepping(null);
        setBusy(false);
        window.setTimeout(() => setFlash({}), 520);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [eventSeq, events, toCell, fallback]);

  useEffect(() => {
    if (clipsFromEvents(events).length > 0) {
      return;
    }
    setCells(cellsFromGotis(gotis, toCell));
  }, [gotis, events, toCell]);

  return { cells, busy, flash, stepping };
}
