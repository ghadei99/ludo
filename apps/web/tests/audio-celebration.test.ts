import { describe, expect, it } from "vitest";
import { cuesFromEvents, immediateCues } from "../src/audio/cues";
import { landingCueForClip } from "../src/audio/motionCues";
import { loadAudioPreferences, saveAudioPreferences, AUDIO_PREFS_KEY } from "../src/audio/preferences";
import { celebrationsFromEvents } from "../src/celebration/queue";
import type { GameEvent } from "@natural-ludo/game-engine/client";

class MemoryStorage {
  private readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

describe("audio cues", () => {
  it("maps events to sounds without touching game state", () => {
    const events: GameEvent[] = [
      { type: "DICE_ROLLED", playerColor: "red", result: 6, turnNumber: 1 },
      { type: "GOTI_MOVED", gotiId: "red-0", path: [] },
      { type: "GOTI_CAPTURED", capturedGotiId: "yellow-0", byGotiId: "red-0", returnedTo: { kind: "yard", color: "yellow", slot: 0 } },
      { type: "GOTI_FINISHED", gotiId: "red-0" },
      { type: "PLAYER_FINISHED", color: "red", place: 1, automatic: false },
      { type: "GAME_COMPLETED", winnerColor: "red", ranking: [{ color: "red", place: 1, automatic: false }] },
    ];
    expect(cuesFromEvents(events)).toEqual([
      "dice",
      "specialSix",
      "movement",
      "capture",
      "gotiHome",
      "victory",
      "completion",
    ]);
  });

  it("does not celebrate an automatically assigned last place with a victory sting", () => {
    expect(
      cuesFromEvents([{ type: "PLAYER_FINISHED", color: "yellow", place: 2, automatic: true }]),
    ).toEqual([]);
  });

  it("plays an immediate musical cue when a completed six-streak is cancelled", () => {
    const cues = cuesFromEvents([
      { type: "DICE_ROLLED", playerColor: "red", result: 4, turnNumber: 1 },
      { type: "THIRD_SIX_VOIDED", playerColor: "red", sixCount: 3, turnNumber: 1 },
    ]);
    expect(cues).toEqual(["dice", "sixCancelled"]);
    expect(immediateCues(cues)).toEqual(["dice", "sixCancelled"]);
  });
});

describe("motion landing cues", () => {
  it("uses star, stack, capture, and home sounds from engine positions only", () => {
    expect(
      landingCueForClip(
        { gotiId: "red-0", kind: "move", path: [{ kind: "track", index: 8 }] },
        [{ id: "red-0", color: "red", index: 0, position: { kind: "track", index: 8 } }],
      ),
    ).toBe("star");
    expect(
      landingCueForClip(
        { gotiId: "red-0", kind: "move", path: [{ kind: "track", index: 1 }] },
        [
          { id: "red-0", color: "red", index: 0, position: { kind: "track", index: 1 } },
          { id: "red-1", color: "red", index: 1, position: { kind: "track", index: 1 } },
        ],
      ),
    ).toBe("stack");
    expect(
      landingCueForClip(
        { gotiId: "yellow-0", kind: "capture-return", path: [{ kind: "yard", color: "yellow", slot: 0 }] },
        [],
      ),
    ).toBe("capture");
    expect(
      landingCueForClip(
        { gotiId: "red-0", kind: "finish", path: [{ kind: "finished", color: "red" }] },
        [{ id: "red-0", color: "red", index: 0, position: { kind: "finished", color: "red" } }],
      ),
    ).toBe("gotiHome");
  });

  it("keeps dice as an immediate cue and does not use motion for the face", () => {
    expect(immediateCues(["dice", "specialSix", "movement", "capture"])).toEqual(["dice", "specialSix"]);
  });
});

describe("audio preferences", () => {
  it("persists mute and separate music/effects volumes", () => {
    const storage = new MemoryStorage();
    saveAudioPreferences(storage, { muted: true, musicVolume: 0.2, effectsVolume: 0.9 });
    expect(storage.getItem(AUDIO_PREFS_KEY)).toContain("musicVolume");
    expect(loadAudioPreferences(storage)).toEqual({ muted: true, musicVolume: 0.2, effectsVolume: 0.9 });
  });
});

describe("celebration queue", () => {
  it("shows a player overlay then a final ranking overlay", () => {
    const queue = celebrationsFromEvents([
      { type: "PLAYER_FINISHED", color: "red", place: 1, automatic: false },
      { type: "PLAYER_FINISHED", color: "yellow", place: 2, automatic: true },
      {
        type: "GAME_COMPLETED",
        winnerColor: "red",
        ranking: [
          { color: "red", place: 1, automatic: false },
          { color: "yellow", place: 2, automatic: true },
        ],
      },
    ]);
    expect(queue[0]).toEqual({ kind: "player", color: "red", place: 1 });
    expect(queue[1]?.kind).toBe("final");
  });
});
