"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DiceFace, GameEvent } from "@natural-ludo/game-engine/client";
import { isDiceFace } from "./diceFaces";

const SETTLE_MS = 1100;

export function useServerDice(events: readonly GameEvent[], eventSeq: number, currentDice: DiceFace | null) {
  const [face, setFace] = useState<DiceFace | null>(currentDice);
  const [spinning, setSpinning] = useState(false);
  const [awaitingServer, setAwaitingServer] = useState(false);
  const [settling, setSettling] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    if (eventSeq === 0) {
      return;
    }
    const rolled = events.find((event) => event.type === "DICE_ROLLED");
    if (!rolled || rolled.type !== "DICE_ROLLED" || !isDiceFace(rolled.result)) {
      return;
    }
    pending.current = false;
    setAwaitingServer(false);
    setFace(rolled.result);
    setSpinning(true);
    setSettling(true);
    const timer = window.setTimeout(() => {
      setSpinning(false);
      setSettling(false);
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [eventSeq, events]);

  useEffect(() => {
    if (currentDice && !spinning && !awaitingServer) {
      setFace(currentDice);
    }
  }, [currentDice, spinning, awaitingServer]);

  const requestRoll = useCallback((send: () => void) => {
    if (pending.current || spinning || settling) {
      return;
    }
    pending.current = true;
    setAwaitingServer(true);
    send();
  }, [spinning, settling]);

  const clearPending = useCallback(() => {
    pending.current = false;
    setAwaitingServer(false);
  }, []);

  return { face, spinning, settling, awaitingServer, requestRoll, clearPending };
}
