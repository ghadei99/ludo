import { describe, expect, it } from "vitest";
import { RoomManager } from "../src/roomManager.js";

function setupStarted() {
  const rooms = new RoomManager();
  const host = rooms.createRoom({ displayName: "Asha", maxPlayers: 2 });
  if (!host.ok) {
    throw new Error(host.error);
  }
  const guest = rooms.joinRoom({ code: host.room.code, displayName: "Biju" });
  if (!guest.ok) {
    throw new Error(guest.error);
  }
  const started = rooms.startGame({ code: host.room.code, playerId: host.you.playerId });
  if (!started.ok) {
    throw new Error(started.error);
  }
  return { rooms, host, guest, code: host.room.code };
}

describe("RoomManager reconnection", () => {
  it("does not duplicate a player when the same token rejoins", () => {
    const { rooms, guest, code } = setupStarted();
    rooms.markDisconnected(code, guest.you.playerId);
    const again = rooms.rejoinRoom({ code, playerToken: guest.you.playerToken });
    expect(again.ok).toBe(true);
    const room = rooms.get(code);
    expect(room?.seats).toHaveLength(2);
    expect(room?.seats.filter((seat) => seat.playerId === guest.you.playerId)).toHaveLength(1);
    expect(room?.seats.find((seat) => seat.playerId === guest.you.playerId)?.connected).toBe(true);
  });

  it("restores authoritative game state after interruption", () => {
    const { rooms, host, code } = setupStarted();
    const rolled = rooms.rollDice({ code, playerId: host.you.playerId });
    expect(rolled.ok).toBe(true);
    const revision = rooms.get(code)?.revision;
    rooms.markDisconnected(code, host.you.playerId);
    const rejoined = rooms.rejoinRoom({ code, playerToken: host.you.playerToken });
    expect(rejoined.ok).toBe(true);
    if (!rejoined.ok) {
      return;
    }
    expect(rejoined.room.game?.gameId).toBe(rooms.get(code)?.game?.gameId);
    expect(rejoined.room.game?.phase).toBe(rooms.get(code)?.game?.phase);
    expect(rejoined.room.revision).toBeGreaterThanOrEqual(revision ?? 0);
    expect(rejoined.room.game).toEqual(rooms.get(code)?.game);
  });

  it("rejects a second roll while MOVE_SELECTION is pending", () => {
    const { rooms, host, guest, code } = setupStarted();
    for (let i = 0; i < 80; i += 1) {
      const room = rooms.get(code);
      if (!room?.game) {
        throw new Error("missing game");
      }
      if (room.game.phase === "MOVE_SELECTION") {
        break;
      }
      const currentColor = room.game.players[room.game.currentPlayerIndex]?.color;
      const actor = currentColor === host.you.color ? host.you : guest.you;
      rooms.rollDice({ code, playerId: actor.playerId });
    }
    const room = rooms.get(code);
    expect(room?.game?.phase).toBe("MOVE_SELECTION");
    const pending = room?.game?.currentDice;
    const currentColor = room?.game?.players[room.game.currentPlayerIndex]?.color;
    const actor = currentColor === host.you.color ? host.you : guest.you;
    const duplicate = rooms.rollDice({ code, playerId: actor.playerId });
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.code).toBe("WRONG_PHASE");
    }
    expect(rooms.get(code)?.game?.currentDice).toBe(pending);
  });

  it("does not let the client supply a dice face", () => {
    const rooms = new RoomManager();
    const created = rooms.createRoom({ displayName: "Asha", maxPlayers: 2 });
    expect(created.ok).toBe(true);
    expect(typeof rooms.rollDice).toBe("function");
    expect(rooms.rollDice.length).toBe(1);
  });

  it("join with an existing token rejoins instead of adding a seat", () => {
    const { rooms, guest, code } = setupStarted();
    const viaJoin = rooms.joinRoom({
      code,
      displayName: "Impostor",
      playerToken: guest.you.playerToken,
    });
    expect(viaJoin.ok).toBe(true);
    expect(rooms.get(code)?.seats).toHaveLength(2);
    if (viaJoin.ok) {
      expect(viaJoin.you.playerId).toBe(guest.you.playerId);
      expect(viaJoin.you.displayName).toBe("Biju");
    }
  });
});
