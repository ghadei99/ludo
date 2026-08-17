"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PlayTable } from "@/src/play/PlayTable";
import { useLocalGame } from "@/src/local/useLocalGame";
import { loadLocalSetup, type LocalSetup } from "@/src/local/setup";
import type { Snapshot } from "@/src/multiplayer/useGameClient";

const FALLBACK: LocalSetup = { playerCount: 2, names: ["Player 1", "Player 2"] };

export default function LocalPlayPage() {
  const router = useRouter();
  const [setup, setSetup] = useState<LocalSetup | null>(null);

  useEffect(() => {
    setSetup(loadLocalSetup(window.sessionStorage) ?? FALLBACK);
  }, []);

  if (!setup) {
    return (
      <main className="gate">
        <p>Setting the board…</p>
      </main>
    );
  }

  return <LocalTable setup={setup} onHome={() => router.push("/")} />;
}

function LocalTable({ setup, onHome }: { setup: LocalSetup; onHome: () => void }) {
  const local = useLocalGame(setup);
  const current = local.game.players[local.game.currentPlayerIndex];
  const currentSeat = local.seats.find((seat) => seat.color === current?.color) ?? local.seats[0];

  const snapshot: Snapshot = {
    code: "LOCAL",
    hostPlayerId: "local-host",
    maxPlayers: setup.playerCount,
    seats: local.seats.map((seat) => ({
      playerId: seat.color,
      displayName: seat.displayName,
      color: seat.color,
      connected: true,
    })),
    status: local.game.status === "COMPLETED" ? "COMPLETED" : "PLAYING",
    game: local.game,
    revision: local.eventSeq,
    you: {
      playerId: currentSeat?.color ?? "red",
      displayName: currentSeat?.displayName ?? "Player 1",
      color: currentSeat?.color ?? "red",
      connected: true,
    },
    playerToken: "local",
  };

  return (
    <PlayTable
      key={local.game.gameId}
      snapshot={snapshot}
      connection="connected"
      error={local.error}
      events={local.events}
      eventSeq={local.eventSeq}
      isHost
      familyMode
      onStart={() => undefined}
      onRoll={local.roll}
      onSelectGoti={local.move}
      onResume={() => undefined}
          onPlayAgain={local.restart}
          onHome={onHome}
          history={local.history}
    />
  );
}
