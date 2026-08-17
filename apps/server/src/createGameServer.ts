import { createServer } from "node:http";
import { Server } from "socket.io";
import { RoomManager } from "./roomManager.js";
import type { RollStore } from "./persistence/rollStore.js";
import { MemoryRollStore } from "./persistence/memoryRollStore.js";

type SocketData = {
  roomCode?: string;
  playerId?: string;
};

export function createGameServer(options: { corsOrigin: string; rollStore?: RollStore }) {
  const httpServer = createServer();
  const io = new Server(httpServer, {
    cors: { origin: options.corsOrigin, methods: ["GET", "POST"] },
    pingInterval: 10000,
    pingTimeout: 20000,
  });
  const rooms = new RoomManager(options.rollStore ?? new MemoryRollStore());

  function emitSnapshot(roomCode: string) {
    const room = rooms.get(roomCode);
    if (!room) {
      return;
    }
    for (const seat of room.seats) {
      io.to(`${roomCode}:${seat.playerId}`).emit("snapshot", rooms.snapshot(room, seat.playerId));
    }
  }

  io.on("connection", (socket) => {
    const data = socket.data as SocketData;

    function bindSeat(roomCode: string, playerId: string) {
      data.roomCode = roomCode;
      data.playerId = playerId;
      void socket.join(roomCode);
      void socket.join(`${roomCode}:${playerId}`);
    }

    socket.on("createRoom", (payload: { displayName: string; maxPlayers: number }, ack?: (value: unknown) => void) => {
      const result = rooms.createRoom(payload);
      if (!result.ok) {
        ack?.(result);
        return;
      }
      bindSeat(result.room.code, result.you.playerId);
      ack?.(rooms.snapshot(result.room, result.you.playerId));
      emitSnapshot(result.room.code);
    });

    socket.on(
      "joinRoom",
      (payload: { code: string; displayName: string; playerToken?: string }, ack?: (value: unknown) => void) => {
        const result = rooms.joinRoom(payload);
        if (!result.ok) {
          ack?.(result);
          return;
        }
        bindSeat(result.room.code, result.you.playerId);
        ack?.(rooms.snapshot(result.room, result.you.playerId));
        emitSnapshot(result.room.code);
      },
    );

    socket.on("rejoinRoom", (payload: { code: string; playerToken: string }, ack?: (value: unknown) => void) => {
      const result = rooms.rejoinRoom(payload);
      if (!result.ok) {
        ack?.(result);
        return;
      }
      bindSeat(result.room.code, result.you.playerId);
      ack?.(rooms.snapshot(result.room, result.you.playerId));
      emitSnapshot(result.room.code);
    });

    socket.on("sync", (ack?: (value: unknown) => void) => {
      if (!data.roomCode || !data.playerId) {
        ack?.({ ok: false, code: "NO_SESSION", error: "Reconnect with your player token." });
        return;
      }
      const room = rooms.get(data.roomCode);
      if (!room) {
        ack?.({ ok: false, code: "ROOM_NOT_FOUND", error: "Room is gone." });
        return;
      }
      ack?.(rooms.snapshot(room, data.playerId));
    });

    socket.on("startGame", (ack?: (value: unknown) => void) => {
      if (!data.roomCode || !data.playerId) {
        ack?.({ ok: false, error: "Not seated." });
        return;
      }
      const result = rooms.startGame({ code: data.roomCode, playerId: data.playerId });
      if (!result.ok) {
        ack?.(result);
        return;
      }
      ack?.({ ok: true });
      io.to(result.room.code).emit("events", result.events);
      emitSnapshot(result.room.code);
    });

    socket.on("rollDice", (...args: unknown[]) => {
      const ack = typeof args[args.length - 1] === "function" ? (args[args.length - 1] as (value: unknown) => void) : undefined;
      if (!data.roomCode || !data.playerId) {
        ack?.({ ok: false, error: "Not seated." });
        return;
      }
      const result = rooms.rollDice({ code: data.roomCode, playerId: data.playerId });
      if (!result.ok) {
        ack?.(result);
        return;
      }
      ack?.({ ok: true });
      io.to(result.room.code).emit("events", result.events);
      emitSnapshot(result.room.code);
    });

    socket.on("selectGoti", (payload: { gotiId: string }, ack?: (value: unknown) => void) => {
      if (!data.roomCode || !data.playerId) {
        ack?.({ ok: false, error: "Not seated." });
        return;
      }
      const result = rooms.selectGoti({
        code: data.roomCode,
        playerId: data.playerId,
        gotiId: payload.gotiId,
      });
      if (!result.ok) {
        ack?.(result);
        return;
      }
      ack?.({ ok: true });
      io.to(result.room.code).emit("events", result.events);
      emitSnapshot(result.room.code);
    });

    socket.on("disconnect", () => {
      if (data.roomCode && data.playerId) {
        rooms.markDisconnected(data.roomCode, data.playerId);
        emitSnapshot(data.roomCode);
      }
    });
  });

  return { httpServer, io, rooms };
}
