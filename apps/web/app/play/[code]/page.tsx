"use client";

import { useParams } from "next/navigation";
import { useGameClient } from "@/src/multiplayer/useGameClient";
import { PlayTable } from "@/src/play/PlayTable";

export default function PlayPage() {
  const params = useParams<{ code: string }>();
  const code = String(params.code ?? "").toUpperCase();
  const client = useGameClient(code);

  if (!client.snapshot) {
    return (
      <main className="gate">
        <p>{client.connection === "reconnecting" ? "Connecting to the game server…" : "Joining room…"}</p>
        {client.error ? <p className="error">{client.error}</p> : null}
      </main>
    );
  }

  return (
    <PlayTable
      snapshot={client.snapshot}
      connection={client.connection}
      error={client.error}
      isHost={client.snapshot.hostPlayerId === client.snapshot.you.playerId}
      onStart={client.startGame}
      onRoll={client.rollDice}
      onSelectGoti={client.selectGoti}
      onResume={client.syncFromServer}
      events={client.events}
      eventSeq={client.eventSeq}
    />
  );
}
