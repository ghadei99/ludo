"use client";

import { useEffect, useMemo, useState } from "react";
import { applyGeneratedRoll, createGame, selectGoti, type DiceFace, type GameState, type Position } from "@natural-ludo/game-engine/client";
import { gameAudio } from "@/src/audio/GameAudioManager";
import { LudoBoard } from "@/src/board/LudoBoard";
import { visualMapForBoard } from "@/src/board/visualMap";

export default function ScenarioLabPage() {
  const [players, setPlayers] = useState<2 | 3 | 4 | 5 | 6>(4);
  const [game, setGame] = useState(() => createGame({ playerCount: 4, gameId: "scenario-lab" }));
  const [gotiId, setGotiId] = useState("red-0");
  const [kind, setKind] = useState<Position["kind"]>("track");
  const [index, setIndex] = useState(0);
  const [message, setMessage] = useState("Place gotis, choose a turn, then force a dice result.");
  const visual = useMemo(() => visualMapForBoard(game.board), [game.board]);
  const cells = useMemo(() => Object.fromEntries(game.gotis.flatMap((goti) => {
    const cell = visual.positionToCell(goti.position); return cell ? [[goti.id, cell]] : [];
  })), [game.gotis, visual]);
  const currentColor = game.players[game.currentPlayerIndex]?.color ?? "red";

  useEffect(() => {
    gameAudio.attach(window.localStorage);
  }, []);

  const reset = (count: typeof players) => {
    setPlayers(count); setGame(createGame({ playerCount: count, gameId: `scenario-${count}` }));
    setGotiId("red-0"); setMessage("Fresh scenario ready.");
  };
  const place = () => {
    const goti = game.gotis.find((item) => item.id === gotiId); if (!goti) return;
    let position: Position;
    if (kind === "yard") position = { kind, color: goti.color, slot: goti.index };
    else if (kind === "track") position = { kind, index: Math.max(0, Math.min(game.board.trackLength - 1, index)) };
    else if (kind === "homeColumn") position = { kind, color: goti.color, index: Math.max(0, Math.min(4, index)) };
    else position = { kind, color: goti.color };
    setGame({ ...game, gotis: game.gotis.map((item) => item.id === gotiId ? { ...item, position } : item), phase: "WAITING_FOR_ROLL", currentDice: null, legalGotiIds: [] });
    setMessage(`${gotiId} placed at ${kind}${kind === "track" || kind === "homeColumn" ? ` ${index}` : ""}.`);
  };
  const roll = (face: DiceFace) => {
    const result = applyGeneratedRoll(game, face);
    if (!result.ok) return setMessage(result.error.message);
    void gameAudio.unlock().then(() => gameAudio.playEvents(result.events));
    setGame(result.state);
    const cancelled = result.events.find((event) => event.type === "THIRD_SIX_VOIDED");
    if (cancelled?.type === "THIRD_SIX_VOIDED") {
      setMessage(`${cancelled.sixCount} sixes cancelled. Roll ${face} still counts — choose a goti.`);
    } else {
      setMessage(result.state.legalGotiIds.length ? `Rolled ${face}. Legal: ${result.state.legalGotiIds.join(", ")}` : `Rolled ${face}. No legal move.`);
    }
  };
  const move = (id: string) => {
    const result = selectGoti(game, id); if (!result.ok) return setMessage(result.error.message);
    setGame(result.state); setMessage(`${id} moved successfully.`);
  };

  return <main className="scenario-lab">
    <section className="lab-controls" data-allow-scroll="true">
      <a href="/">← Home</a><h1>Scenario Lab</h1><p>{message}</p>
      <label>Players <select value={players} onChange={(e) => reset(Number(e.target.value) as typeof players)}>{[2,3,4,5,6].map(n => <option key={n}>{n}</option>)}</select></label>
      <label>Turn <select value={currentColor} onChange={(e) => setGame({ ...game, currentPlayerIndex: game.players.findIndex(p => p.color === e.target.value), phase: "WAITING_FOR_ROLL", currentDice: null, legalGotiIds: [] })}>{game.players.map(p => <option key={p.color}>{p.color}</option>)}</select></label>
      <label>Goti <select value={gotiId} onChange={(e) => setGotiId(e.target.value)}>{game.gotis.map(g => <option key={g.id}>{g.id}</option>)}</select></label>
      <label>Place <select value={kind} onChange={(e) => setKind(e.target.value as Position["kind"])}>{["yard","track","homeColumn","finished"].map(k => <option key={k}>{k}</option>)}</select></label>
      {(kind === "track" || kind === "homeColumn") ? <label>Index <input type="number" value={index} onChange={(e) => setIndex(Number(e.target.value))} /></label> : null}
      <button className="primary" onClick={place}>Place goti</button>
      <div className="lab-dice">{([1,2,3,4,5,6] as DiceFace[]).map(face => <button key={face} onClick={() => roll(face)}>{face}</button>)}</div>
    </section>
    <section className="lab-board"><LudoBoard state={game} myColor={currentColor} selectedGotiId={null} onSelectGoti={move} inputLocked={false} motionBusy={false} cells={cells} flash={{}} stepping={null} seats={game.players.map(p => ({ color: p.color, displayName: p.color, connected: true, you: p.color === currentColor }))} currentColor={currentColor} turnCue="TEST TURN" visual={visual} /></section>
  </main>;
}
