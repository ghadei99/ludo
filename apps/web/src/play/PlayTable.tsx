"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LudoBoard } from "../board/LudoBoard";
import { usePieceMotion } from "../board/usePieceMotion";
import { visualMapForBoard } from "../board/visualMap";
import { AudioControls } from "../audio/AudioControls";
import { useGameAudio } from "../audio/useGameAudio";
import { CelebrationOverlay } from "../celebration/CelebrationOverlay";
import { celebrationsFromEvents, type Celebration } from "../celebration/queue";
import { GameplayFocus } from "../focus/GameplayFocus";
import type { Snapshot } from "../multiplayer/useGameClient";
import type { GameEvent } from "@natural-ludo/game-engine/client";
import { PhysicalDice } from "./PhysicalDice";
import { useServerDice } from "./useServerDice";
import { soleLegalGotiId } from "./autoMove";
import { noticeFromEvents, type PlayNotice } from "./notices";
import { TableSheets } from "./TableSheets";
import type { LocalRoll } from "../local/rollHistory";
import { gameAudio } from "../audio/GameAudioManager";

type Props = {
  snapshot: Snapshot;
  connection: "connected" | "reconnecting" | "restored" | "offline";
  error: string | null;
  events: readonly GameEvent[];
  eventSeq: number;
  isHost: boolean;
  onStart: () => void;
  onRoll: () => void;
  onSelectGoti: (gotiId: string) => void;
  onResume: () => void;
  familyMode?: boolean;
  onHome?: () => void;
  onPlayAgain?: () => void;
  history?: readonly LocalRoll[];
};

export function PlayTable({
  snapshot,
  connection,
  error,
  events,
  eventSeq,
  isHost,
  onStart,
  onRoll,
  onSelectGoti,
  onResume,
  familyMode = false,
  onHome,
  onPlayAgain,
  history = [],
}: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [queue, setQueue] = useState<Celebration[]>([]);
  const [notice, setNotice] = useState<PlayNotice | null>(null);
  const [sheet, setSheet] = useState<"rules" | "history" | null>(null);
  const autoSeq = useRef(0);
  const game = snapshot.game;
  const playing = snapshot.status === "PLAYING" || snapshot.status === "COMPLETED";
  const audio = useGameAudio(snapshot.status === "PLAYING", events, eventSeq);
  const names = useMemo(() => {
    const map: Record<string, string> = {};
    for (const seat of snapshot.seats) {
      map[seat.color] = seat.displayName;
    }
    return map;
  }, [snapshot.seats]);
  const currentColor = game?.players[game.currentPlayerIndex]?.color ?? snapshot.you.color;
  const myColor = familyMode ? currentColor : snapshot.you.color;
  const myTurn = Boolean(game && game.players[game.currentPlayerIndex]?.color === myColor);
  const inputLocked = !familyMode && (connection === "reconnecting" || connection === "offline");
  const dice = useServerDice(events, eventSeq, game?.currentDice ?? null);
  const visual = useMemo(() => visualMapForBoard(game?.board), [game?.board]);
  const motion = usePieceMotion(game?.gotis ?? [], events, eventSeq, visual);
  const legalCount = game?.legalGotiIds.length ?? 0;
  const canRoll =
    myTurn &&
    game?.phase === "WAITING_FOR_ROLL" &&
    !inputLocked &&
    !dice.awaitingServer &&
    !dice.spinning &&
    !dice.settling &&
    !motion.busy &&
    game.status === "IN_PROGRESS";

  useEffect(() => {
    if (eventSeq === 0) {
      return;
    }
    const next = celebrationsFromEvents(events);
    if (next.length > 0) {
      setQueue((current) => [...current, ...next]);
    }
    const toast = noticeFromEvents(events, names);
    if (toast) {
      setNotice(toast);
    }
  }, [eventSeq, events, names]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const ms = notice.tone === "pass" ? 1400 : 1500;
    const timer = window.setTimeout(() => setNotice(null), ms);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (game?.phase === "WAITING_FOR_ROLL") {
      setSelected(null);
    }
  }, [game?.phase, game?.turnNumber]);

  useEffect(() => {
    if (!familyMode || !game || game.phase !== "MOVE_SELECTION") {
      return;
    }
    if (dice.spinning || dice.settling || motion.busy || inputLocked) {
      return;
    }
    if (game.legalGotiIds.length === 0) {
      return;
    }
    const only = soleLegalGotiId(game.legalGotiIds, game.gotis);
    if (!only || autoSeq.current === eventSeq) {
      return;
    }
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 160 : 520;
    const timer = window.setTimeout(() => {
      autoSeq.current = eventSeq;
      onSelectGoti(only);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [familyMode, game, dice.spinning, dice.settling, motion.busy, inputLocked, eventSeq, onSelectGoti]);

  const skip = useCallback(() => {
    setQueue((current) => current.slice(1));
  }, []);

  useEffect(() => {
    if (error) {
      dice.clearPending();
    }
  }, [error, dice.clearPending]);

  const ranking = game?.ranking ?? [];
  const celeb = queue[0] ?? null;
  const celebKey = celeb ? `${celeb.kind}-${celeb.kind === "player" ? celeb.color : "final"}` : "";
  const passTo =
    familyMode && celeb?.kind === "player" && game?.status === "IN_PROGRESS"
      ? names[currentColor] ?? null
      : null;

  useEffect(() => {
    if (!celebKey || !celeb) {
      return;
    }
    if (celeb.kind === "player") {
      gameAudio.playCue("victory");
      return;
    }
    const timer = window.setTimeout(() => gameAudio.playCue("completion"), 400);
    return () => window.clearTimeout(timer);
  }, [celebKey, celeb]);

  let turnCue = "YOUR TURN";
  if (!game || game.status === "COMPLETED") {
    turnCue = "Match complete";
  } else if (notice?.tone === "extra" && game.phase === "WAITING_FOR_ROLL") {
    turnCue = "EXTRA ROLL";
  } else if (game.phase === "WAITING_FOR_ROLL") {
    turnCue = "YOUR TURN";
  } else if (game.phase === "MOVE_SELECTION") {
    if (legalCount === 0) {
      turnCue = "NO MOVE";
    } else if (soleLegalGotiId(game.legalGotiIds, game.gotis)) {
      turnCue = "Moving";
    } else {
      turnCue = "Choose a goti";
    }
  }

  const roll = () => {
    audio.unlock();
    dice.requestRoll(onRoll);
  };

  return (
    <GameplayFocus
      active={playing}
      onResume={onResume}
      connection={connection}
      showNetwork={!familyMode}
      extraStatus={<AudioControls prefs={audio.prefs} onChange={audio.update} onUnlock={audio.unlock} />}
      extraMenu={
        <>
          <button type="button" className="menu-item" onClick={() => setSheet("rules")}>
            Rules
          </button>
          <button type="button" className="menu-item" onClick={() => setSheet("history")}>
            History
          </button>
          {familyMode ? (
            <button type="button" className="menu-item" onClick={onHome}>
              Home
            </button>
          ) : null}
        </>
      }
    >
      <main className={`table-layout ${playing ? "is-playing" : "is-lobby"} ${familyMode ? "is-family" : ""}`}>
        <header className="table-hud">
          {familyMode ? <span className="brand">Natural Ludo</span> : <span className="hud-code">{snapshot.code}</span>}
          {error ? <span className="error">{error}</span> : null}
          {!familyMode && snapshot.status === "WAITING" ? (
            <span>
              {snapshot.seats.length}/{snapshot.maxPlayers}
            </span>
          ) : null}
          {!familyMode && isHost && snapshot.status === "WAITING" ? (
            <button
              type="button"
              className="primary start-btn"
              onClick={() => {
                audio.unlock();
                onStart();
              }}
              disabled={snapshot.seats.length !== snapshot.maxPlayers}
            >
              Start game
            </button>
          ) : null}
        </header>

        <section className="table-arena">
          <LudoBoard
            state={game}
            myColor={myColor}
            selectedGotiId={selected}
            inputLocked={inputLocked || dice.spinning || dice.settling}
            motionBusy={motion.busy}
            cells={motion.cells}
            flash={motion.flash}
            stepping={motion.stepping}
            currentColor={currentColor}
            turnCue={turnCue}
            visual={visual}
            centerpiece={
              <PhysicalDice
                face={dice.face}
                spinning={dice.spinning}
                canRoll={canRoll}
                hint={canRoll}
                color={currentColor}
                onRoll={roll}
              />
            }
            seats={snapshot.seats.map((seat) => ({
              color: seat.color,
              displayName: seat.displayName,
              connected: seat.connected,
              you: false,
            }))}
            onSelectGoti={(gotiId) => {
              setSelected(gotiId);
              onSelectGoti(gotiId);
            }}
          />
          {notice ? (
            <p className={`play-toast tone-${notice.tone}`} role="status">
              {notice.text}
            </p>
          ) : null}
          <CelebrationOverlay
            celebration={celeb}
            names={names}
            ranking={ranking}
            onSkip={skip}
            passTo={passTo}
            finalActions={
              familyMode && celeb?.kind === "final" ? (
                <>
                  <button type="button" className="primary" onClick={onPlayAgain}>
                    Play again
                  </button>
                  <button type="button" className="ghost-btn" onClick={onHome}>
                    Home
                  </button>
                </>
              ) : null
            }
          />
        </section>
        <TableSheets open={sheet} history={history} names={names} onClose={() => setSheet(null)} />
      </main>
    </GameplayFocus>
  );
}
