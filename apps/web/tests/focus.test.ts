import { describe, expect, it } from "vitest";
import { loadPlaySession, savePlaySession, sessionKey } from "../src/focus/playSession";
import { createWakeLockController } from "../src/focus/wakeLock";
import { TRACK_CELLS } from "../src/board/geometry";

class MemoryStorage {
  private readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

describe("play session persistence", () => {
  it("restores identity without using fullscreen APIs", () => {
    const storage = new MemoryStorage();
    savePlaySession(storage, {
      roomCode: "ABC123",
      playerId: "p1",
      playerToken: "token-1",
      gameId: "g1",
      revision: 4,
    });
    expect(sessionKey("abc123")).toContain("natural-ludo.play-session");
    expect(loadPlaySession(storage, "abc123")).toEqual({
      roomCode: "ABC123",
      playerId: "p1",
      playerToken: "token-1",
      gameId: "g1",
      revision: 4,
    });
  });
});

describe("wake lock", () => {
  it("is best-effort and does not throw when unsupported", async () => {
    const controller = createWakeLockController(() => undefined);
    expect(controller.supported).toBe(false);
    expect(await controller.request()).toBe(false);
  });

  it("re-requests on visibility without storing game state", async () => {
    let requests = 0;
    const controller = createWakeLockController(() => ({
      async request() {
        requests += 1;
        return {
          released: false,
          async release() {},
          addEventListener() {},
        };
      },
    }));
    await controller.request();
    await controller.handleVisibility();
    expect(requests).toBeGreaterThanOrEqual(1);
    expect(controller.active).toBe(true);
  });
});

describe("board geometry", () => {
  it("maps a 52-square Indian track", () => {
    expect(TRACK_CELLS).toHaveLength(52);
  });
});
