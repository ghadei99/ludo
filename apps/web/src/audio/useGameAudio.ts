"use client";

import { useCallback, useEffect, useState } from "react";
import type { GameEvent } from "@natural-ludo/game-engine/client";
import { gameAudio } from "./GameAudioManager";
import type { AudioPreferences } from "./preferences";

export function useGameAudio(playing: boolean, events: readonly GameEvent[], eventSeq: number) {
  const [prefs, setPrefs] = useState<AudioPreferences>(() => gameAudio.getPreferences());

  useEffect(() => {
    gameAudio.attach(window.localStorage);
    setPrefs(gameAudio.getPreferences());
    return () => {
      gameAudio.stopMusic();
    };
  }, []);

  useEffect(() => {
    if (playing && !prefs.muted) {
      void gameAudio.unlock().then(() => gameAudio.startMusic());
    } else {
      gameAudio.stopMusic();
    }
  }, [playing, prefs.muted]);

  useEffect(() => {
    if (eventSeq === 0) {
      return;
    }
    gameAudio.playEvents(events);
  }, [eventSeq, events]);

  const update = useCallback((partial: Partial<AudioPreferences>) => {
    const next = gameAudio.setPreferences(partial);
    setPrefs(next);
    return next;
  }, []);

  const unlock = useCallback(() => {
    void gameAudio.unlock();
  }, []);

  return { prefs, update, unlock };
}
