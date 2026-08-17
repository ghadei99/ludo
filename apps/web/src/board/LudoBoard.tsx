"use client";

import type { GameState, Goti } from "@natural-ludo/game-engine/client";
import { finishedGotiCount } from "@natural-ludo/game-engine/client";
import type { ReactNode } from "react";
import { BoardArt } from "./BoardArt";
import { GotiPiece } from "./GotiPiece";
import { stackOffset, yardBounds, type Cell } from "./geometry";

type SeatInfo = { color: string; displayName: string; connected: boolean; you: boolean };

type Props = {
  state: GameState | null;
  myColor: string;
  selectedGotiId: string | null;
  onSelectGoti: (gotiId: string) => void;
  inputLocked: boolean;
  motionBusy: boolean;
  cells: Record<string, Cell>;
  flash: Record<string, string>;
  stepping: Cell | null;
  seats: SeatInfo[];
  currentColor: string | null;
  turnCue?: string;
  centerpiece?: ReactNode;
};

function occupancy(gotis: readonly Goti[], cells: Record<string, Cell>) {
  const groups = new Map<string, Goti[]>();
  for (const goti of gotis) {
    const cell = cells[goti.id];
    if (!cell) {
      continue;
    }
    const key = `${cell.x.toFixed(2)}:${cell.y.toFixed(2)}`;
    const list = groups.get(key) ?? [];
    list.push(goti);
    groups.set(key, list);
  }
  return groups;
}

function cellKey(cell: Cell): string {
  return `${cell.x.toFixed(2)}:${cell.y.toFixed(2)}`;
}

export function LudoBoard({
  state,
  myColor,
  selectedGotiId,
  onSelectGoti,
  inputLocked,
  motionBusy,
  cells,
  flash,
  stepping,
  seats,
  currentColor,
  turnCue,
  centerpiece,
}: Props) {
  const gotis = state?.gotis ?? [];
  const legal = new Set(state?.legalGotiIds ?? []);
  const canSelect = Boolean(state && state.phase === "MOVE_SELECTION" && !inputLocked && !motionBusy);
  const groups = occupancy(gotis, cells);
  const occupiedKeys = new Set<string>();
  const occupied: Cell[] = [];
  for (const goti of gotis) {
    if (goti.position.kind !== "track" && goti.position.kind !== "homeColumn") {
      continue;
    }
    const cell = cells[goti.id];
    if (!cell) {
      continue;
    }
    const key = cellKey(cell);
    if (occupiedKeys.has(key)) {
      continue;
    }
    occupiedKeys.add(key);
    occupied.push(cell);
  }
  const landing = gotis.flatMap((goti) => {
    if (!flash[goti.id]) {
      return [];
    }
    const cell = cells[goti.id];
    return cell ? [cell] : [];
  });

  return (
    <div className="board-wrap" role="application" aria-label="Indian Ludo board">
      <svg viewBox="-0.2 -0.2 15.4 15.4" className="board-svg">
        <BoardArt currentColor={currentColor} />
        <g className="cell-markers">
          {occupied.map((cell) => (
            <rect
              key={`occ-${cellKey(cell)}`}
              x={cell.x + 0.12}
              y={cell.y + 0.12}
              width={0.76}
              height={0.76}
              rx={0.14}
              className="cell-occupied"
            />
          ))}
          {stepping ? (
            <rect
              x={stepping.x + 0.08}
              y={stepping.y + 0.08}
              width={0.84}
              height={0.84}
              rx={0.16}
              className="cell-stepping"
            />
          ) : null}
          {landing.map((cell) => (
            <rect
              key={`land-${cellKey(cell)}`}
              x={cell.x + 0.06}
              y={cell.y + 0.06}
              width={0.88}
              height={0.88}
              rx={0.16}
              className="cell-landing"
            />
          ))}
        </g>
      </svg>
      {seats.map((seat) => {
        const origin = yardBounds(seat.color);
        const finished = state ? finishedGotiCount(state, seat.color) : 0;
        const turn = currentColor === seat.color;
        return (
          <div
            key={seat.color}
            className={`seat-chip seat-${seat.color} ${turn ? "is-turn" : ""}`}
            style={{
              left: `${(origin.x / 15) * 100}%`,
              top: `${(origin.y / 15) * 100}%`,
              width: `${(6 / 15) * 100}%`,
            }}
          >
            <strong>{seat.displayName}</strong>
            {turn ? <b>{turnCue ?? "YOUR TURN"}</b> : null}
            <span>
              {finished} / 4 home
              {seat.connected ? null : " · away"}
            </span>
          </div>
        );
      })}
      {centerpiece ? <div className="board-centerpiece">{centerpiece}</div> : null}
      <div className="goti-layer">
        {Array.from(groups.values()).map((stack) =>
          stack.map((goti, index) => {
            const cell = cells[goti.id];
            if (!cell) {
              return null;
            }
            const offset = stackOffset(index, stack.length);
            const mine = goti.color === myColor;
            const enabled = canSelect && mine && legal.has(goti.id);
            const highlighted = Boolean(
              state && state.phase === "MOVE_SELECTION" && !motionBusy && !inputLocked && legal.has(goti.id),
            );
            return (
              <div
                key={goti.id}
                className={`goti-slot ${flash[goti.id] ? `flash-${flash[goti.id]}` : ""}`}
                style={{
                  left: `${((cell.x + offset.x) / 15) * 100}%`,
                  top: `${((cell.y + offset.y) / 15) * 100}%`,
                }}
              >
                <GotiPiece
                  color={goti.color}
                  legal={highlighted}
                  dim={Boolean(canSelect && mine && !legal.has(goti.id))}
                  selected={selectedGotiId === goti.id}
                  flash={flash[goti.id]}
                  disabled={!enabled}
                  label={`${goti.color} goti ${goti.index + 1}`}
                  onSelect={() => onSelectGoti(goti.id)}
                />
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}
