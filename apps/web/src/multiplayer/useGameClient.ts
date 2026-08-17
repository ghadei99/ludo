"use client";

import { io, type Socket } from "socket.io-client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadPlaySession, savePlaySession } from "../focus/playSession";
import type { GameEvent } from "@natural-ludo/game-engine/client";

export type Snapshot = {
  code: string;
  hostPlayerId: string;
  maxPlayers: number;
  seats: { playerId: string; displayName: string; color: string; connected: boolean }[];
  status: "WAITING" | "PLAYING" | "COMPLETED";
  game: import("@natural-ludo/game-engine/client").GameState | null;
  revision: number;
  you: { playerId: string; displayName: string; color: string; connected: boolean };
  playerToken: string;
};

type Connection = "connected" | "reconnecting" | "restored" | "offline";

const serverUrl = process.env.NEXT_PUBLIC_GAME_SERVER_URL ?? "http://localhost:3001";

export function useGameClient(roomCode: string | null) {
  const socketRef = useRef<Socket | null>(null);
  const roomCodeRef = useRef(roomCode);
  roomCodeRef.current = roomCode;
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [connection, setConnection] = useState<Connection>("reconnecting");
  const [error, setError] = useState<string | null>(null);
  const restoredOnce = useRef(false);
  const [eventBatch, setEventBatch] = useState<{ seq: number; events: GameEvent[] }>({ seq: 0, events: [] });

  const applySnapshot = useCallback((next: Snapshot) => {
    setSnapshot(next);
    savePlaySession(window.localStorage, {
      roomCode: next.code,
      playerId: next.you.playerId,
      playerToken: next.playerToken,
      gameId: next.game?.gameId ?? null,
      revision: next.revision,
    });
  }, []);

  useEffect(() => {
    const socket = io(serverUrl, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnection(restoredOnce.current ? "restored" : "connected");
      const code = roomCodeRef.current;
      if (!code) {
        return;
      }
      const session = loadPlaySession(window.localStorage, code);
      if (session) {
        socket.emit(
          "rejoinRoom",
          { code: session.roomCode, playerToken: session.playerToken },
          (response: Snapshot | { ok: false; error: string }) => {
            if ("playerToken" in response) {
              restoredOnce.current = true;
              applySnapshot(response);
              setConnection("restored");
              setError(null);
            } else if ("error" in response) {
              setError(response.error);
            }
          },
        );
        return;
      }
      socket.emit(
        "joinRoom",
        { code, displayName: "Player" },
        (response: Snapshot | { ok: false; error: string }) => {
          if ("playerToken" in response) {
            applySnapshot(response);
            setError(null);
          } else if ("error" in response) {
            setError(response.error);
          }
        },
      );
    });

    socket.on("disconnect", () => {
      setConnection(typeof navigator !== "undefined" && navigator.onLine ? "reconnecting" : "offline");
    });

    socket.on("snapshot", (next: Snapshot) => {
      applySnapshot(next);
    });

    socket.on("events", (events: GameEvent[]) => {
      if (events.length > 0) {
        setEventBatch((current) => ({ seq: current.seq + 1, events }));
      }
    });

    socket.on("connect_error", () => {
      setConnection("reconnecting");
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [applySnapshot]);

  const syncFromServer = useCallback(() => {
    const socket = socketRef.current;
    if (!socket) {
      return;
    }
    if (!socket.connected) {
      socket.connect();
      return;
    }
    socket.emit("sync", (response: Snapshot | { ok: false; error?: string }) => {
      if (response && "playerToken" in response) {
        applySnapshot(response);
        setConnection("restored");
      }
    });
  }, [applySnapshot]);

  const createRoom = useCallback(
    (displayName: string, maxPlayers: number) => {
      socketRef.current?.emit("createRoom", { displayName, maxPlayers }, (response: Snapshot | { ok: false; error: string }) => {
        if ("playerToken" in response) {
          applySnapshot(response);
          setError(null);
        } else {
          setError("error" in response ? response.error : "Could not create room");
        }
      });
    },
    [applySnapshot],
  );

  const joinRoom = useCallback(
    (code: string, displayName: string) => {
      const session = loadPlaySession(window.localStorage, code);
      socketRef.current?.emit(
        "joinRoom",
        { code, displayName, playerToken: session?.playerToken },
        (response: Snapshot | { ok: false; error: string }) => {
          if ("playerToken" in response) {
            applySnapshot(response);
            setError(null);
          } else {
            setError("error" in response ? response.error : "Could not join");
          }
        },
      );
    },
    [applySnapshot],
  );

  const startGame = useCallback(() => {
    socketRef.current?.emit("startGame", (response: { ok?: boolean; error?: string }) => {
      if (response && response.ok === false) {
        setError(response.error ?? "Could not start");
      }
    });
  }, []);

  const rollDice = useCallback(() => {
    socketRef.current?.emit("rollDice", (response: { ok?: boolean; error?: string }) => {
      if (response && response.ok === false) {
        setError(response.error ?? "Could not roll");
      }
    });
  }, []);

  const selectGoti = useCallback((gotiId: string) => {
    socketRef.current?.emit("selectGoti", { gotiId }, (response: { ok?: boolean; error?: string }) => {
      if (response && response.ok === false) {
        setError(response.error ?? "Could not move");
      }
    });
  }, []);

  return useMemo(
    () => ({
      snapshot,
      connection,
      error,
      events: eventBatch.events,
      eventSeq: eventBatch.seq,
      createRoom,
      joinRoom,
      startGame,
      rollDice,
      selectGoti,
      syncFromServer,
    }),
    [snapshot, connection, error, eventBatch, createRoom, joinRoom, startGame, rollDice, selectGoti, syncFromServer],
  );
}
