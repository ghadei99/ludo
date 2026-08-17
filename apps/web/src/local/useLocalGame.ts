"use client";

import { useCallback, useMemo, useState } from "react";
import type { GameEvent, GameState } from "@natural-ludo/game-engine/client";
import { applyGeneratedRoll, createGame, selectGoti } from "@natural-ludo/game-engine/client";
import { buildLocalSeats, type LocalSetup } from "./setup";
import { rollLocalD6 } from "./rollLocalD6";
import type { LocalRoll } from "./rollHistory";

function newGameId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}`;
}

export function useLocalGame(setup: LocalSetup) {
  const seats = useMemo(() => buildLocalSeats(setup), [setup]);
  const [game, setGame] = useState<GameState>(() =>
    createGame({ playerCount: setup.playerCount, gameId: newGameId() }),
  );
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [eventSeq, setEventSeq] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<LocalRoll[]>([]);

  const publish = useCallback((next: GameState, nextEvents: GameEvent[]) => {
    setGame(next);
    setEvents(nextEvents);
    setEventSeq((seq) => seq + 1);
    setError(null);
    const rolled = nextEvents.flatMap((event) =>
      event.type === "DICE_ROLLED"
        ? [{ turnNumber: event.turnNumber, color: event.playerColor, result: event.result }]
        : [],
    );
    if (rolled.length > 0) {
      setHistory((current) => [...current, ...rolled]);
    }
  }, []);

  const roll = useCallback(() => {
    if (game.phase !== "WAITING_FOR_ROLL" || game.status !== "IN_PROGRESS") {
      return;
    }
    const face = rollLocalD6();
    const applied = applyGeneratedRoll(game, face);
    if (!applied.ok) {
      setError(applied.error.message);
      return;
    }
    publish(applied.state, applied.events);
  }, [game, publish]);

  const move = useCallback(
    (gotiId: string) => {
      if (game.phase !== "MOVE_SELECTION") {
        return;
      }
      const applied = selectGoti(game, gotiId);
      if (!applied.ok) {
        setError(applied.error.message);
        return;
      }
      publish(applied.state, applied.events);
    },
    [game, publish],
  );

  const restart = useCallback(() => {
    const next = createGame({ playerCount: setup.playerCount, gameId: newGameId() });
    setGame(next);
    setEvents([]);
    setEventSeq(0);
    setError(null);
    setHistory([]);
  }, [setup.playerCount]);

  return { seats, game, events, eventSeq, error, history, roll, move, restart };
}
