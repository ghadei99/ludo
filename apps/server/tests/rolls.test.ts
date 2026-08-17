import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FileRollStore } from "../src/persistence/fileRollStore.js";
import { MemoryRollStore } from "../src/persistence/memoryRollStore.js";
import { RoomManager } from "../src/roomManager.js";

const srcDir = join(dirname(fileURLToPath(import.meta.url)), "../src");

describe("durable rolls", () => {
  it("records an append-only roll before the game state is replaced for broadcast", () => {
    const store = new MemoryRollStore();
    const rooms = new RoomManager(store);
    const host = rooms.createRoom({ displayName: "Asha", maxPlayers: 2 });
    if (!host.ok) {
      throw new Error(host.error);
    }
    rooms.joinRoom({ code: host.room.code, displayName: "Biju" });
    rooms.startGame({ code: host.room.code, playerId: host.you.playerId });
    const rolled = rooms.rollDice({ code: host.room.code, playerId: host.you.playerId });
    expect(rolled.ok).toBe(true);
    const gameId = rooms.get(host.room.code)?.game?.gameId;
    expect(gameId).toBeTruthy();
    const records = store.listByGame(gameId ?? "");
    expect(records).toHaveLength(1);
    expect(records[0]?.playerId).toBe(host.you.playerId);
    expect(records[0]?.result).toBeGreaterThanOrEqual(1);
    expect(records[0]?.result).toBeLessThanOrEqual(6);
    expect(records[0]?.entropySource).toBe("node:crypto.randomInt");
    const snap = rooms.snapshot(rooms.get(host.room.code)!, host.you.playerId);
    expect(snap.rolls).toHaveLength(1);
  });

  it("keeps previous rolls when a new FileRollStore is opened on the same log", () => {
    const dir = mkdtempSync(join(tmpdir(), "natural-ludo-rolls-"));
    const file = join(dir, "rolls.jsonl");
    const first = new FileRollStore(file);
    first.append({
      rollId: "roll-1",
      gameId: "game-1",
      turnNumber: 1,
      playerId: "p1",
      result: 4,
      createdAt: new Date().toISOString(),
      entropySource: "node:crypto.randomInt",
    });
    const second = new FileRollStore(file);
    expect(second.listByGame("game-1")).toHaveLength(1);
    expect(readFileSync(file, "utf8").trim().split("\n")).toHaveLength(1);
  });
});

describe("production dice protocol", () => {
  it("does not import test-only commit or COMMIT_ROLL in the server", () => {
    const roomManager = readFileSync(join(srcDir, "roomManager.ts"), "utf8");
    const gameServer = readFileSync(join(srcDir, "createGameServer.ts"), "utf8");
    for (const source of [roomManager, gameServer]) {
      expect(source).not.toContain("COMMIT_ROLL");
      expect(source).not.toContain("commitRollForTests");
      expect(source).not.toContain("@natural-ludo/game-engine/testing");
      expect(source).not.toContain("applyGeneratedRoll");
    }
    expect(roomManager).toContain("applyAuthoritativeRoll");
    expect(gameServer).toContain('socket.on("rollDice"');
    expect(gameServer).not.toMatch(/rooms\.rollDice\([^)]*result/);
  });
});
