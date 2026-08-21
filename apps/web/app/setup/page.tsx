"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  SETUP_COLOR_MARK,
  buildLocalSeats,
  defaultPlayerNames,
  isLocalPlayerCount,
  saveLocalSetup,
  type LocalPlayerCount,
} from "@/src/local/setup";

export default function SetupPage() {
  const router = useRouter();
  const [playerCount, setPlayerCount] = useState<LocalPlayerCount>(2);
  const [names, setNames] = useState<string[]>(defaultPlayerNames(6));

  const seats = useMemo(() => buildLocalSeats({ playerCount, names }), [playerCount, names]);

  return (
    <main className="home family-home">
      <header className="setup-header">
        <button type="button" className="back-btn" aria-label="Back to home" onClick={() => router.push("/")}>←</button>
        <div><p className="kicker">Pass and play</p><h1>Who is playing?</h1></div>
      </header>
      <p className="setup-help">Choose the number of players, then add the names you use at home.</p>
      <div className="count-row" role="group" aria-label="Number of players">
        {([2, 3, 4, 5, 6] as const).map((count) => (
          <button
            key={count}
            type="button"
            className={count === playerCount ? "count-btn is-on" : "count-btn"}
            onClick={() => {
              setPlayerCount(count);
              setNames((current) => {
                const next = [...current];
                while (next.length < 6) {
                  next.push(`Player ${next.length + 1}`);
                }
                return next;
              });
            }}
          >
            {count}
          </button>
        ))}
      </div>
      <ul className="setup-list">
        {seats.map((seat, index) => (
          <li key={seat.color} className={`setup-row setup-${seat.color}`}>
            <span className="setup-color">
              {SETUP_COLOR_MARK[seat.color] ?? ""} {seat.color}
            </span>
            <label>
              <input
                aria-label={`${seat.color} player name`}
                placeholder={`Player ${index + 1}`}
                value={names[index] ?? ""}
                onChange={(event) => {
                  const next = [...names];
                  next[index] = event.target.value;
                  setNames(next);
                }}
                autoComplete="nickname"
              />
            </label>
          </li>
        ))}
      </ul>
      <button type="button" className="primary primary-large"
        onClick={() => {
          if (!isLocalPlayerCount(playerCount)) {
            return;
          }
          saveLocalSetup(window.sessionStorage, { playerCount, names: names.slice(0, playerCount) });
          router.push("/local");
        }}
      >
        Set the board <span aria-hidden>→</span>
      </button>
    </main>
  );
}
