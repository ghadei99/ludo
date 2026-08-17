import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { clipsFromEvents, displayCellsForClip } from "../src/board/motion";
import { TRACK_CELLS, positionToCell } from "../src/board/geometry";
import { DICE_FACE_TRANSFORM, isDiceFace } from "../src/play/diceFaces";
import type { GameEvent } from "@natural-ludo/game-engine/client";

describe("board geometry", () => {
  it("maps a 52-square Indian track", () => {
    expect(TRACK_CELLS).toHaveLength(52);
  });

  it("maps engine positions onto the board without inventing rules", () => {
    expect(positionToCell({ kind: "track", index: 0 })).toEqual({ x: 6, y: 13 });
    expect(positionToCell({ kind: "yard", color: "red", slot: 0 })).toEqual({ x: 1, y: 10 });
    expect(positionToCell({ kind: "homeColumn", color: "red", index: 0 })).toEqual({ x: 7, y: 13 });
    expect(positionToCell({ kind: "finished", color: "red" })).toEqual({ x: 7, y: 7 });
  });
});

describe("piece motion", () => {
  it("walks every square in the engine path instead of teleporting", () => {
    const events: GameEvent[] = [
      {
        type: "GOTI_MOVED",
        gotiId: "red-0",
        path: [
          { kind: "track", index: 1 },
          { kind: "track", index: 2 },
          { kind: "track", index: 3 },
          { kind: "track", index: 4 },
        ],
      },
    ];
    const clips = clipsFromEvents(events);
    expect(clips).toHaveLength(1);
    const steps = displayCellsForClip({ x: 6, y: 13 }, clips[0]!);
    expect(steps.length).toBeGreaterThan(4);
    expect(steps[steps.length - 1]).toEqual(positionToCell({ kind: "track", index: 4 }));
  });

  it("returns a captured goti toward its yard after the engine capture event", () => {
    const events: GameEvent[] = [
      { type: "GOTI_CAPTURED", capturedGotiId: "yellow-0", byGotiId: "red-0", returnedTo: { kind: "yard", color: "yellow", slot: 0 } },
    ];
    const clips = clipsFromEvents(events);
    expect(clips[0]?.kind).toBe("capture-return");
    const steps = displayCellsForClip({ x: 6, y: 9 }, clips[0]!);
    expect(steps[steps.length - 1]).toEqual(positionToCell({ kind: "yard", color: "yellow", slot: 0 }));
  });
});

describe("server dice presentation", () => {
  it("maps only server faces 1–6 and does not use Math.random", () => {
    const root = dirname(fileURLToPath(import.meta.url));
    const diceSource = [
      readFileSync(join(root, "../src/play/diceFaces.ts"), "utf8"),
      readFileSync(join(root, "../src/play/PhysicalDice.tsx"), "utf8"),
      readFileSync(join(root, "../src/play/useServerDice.ts"), "utf8"),
    ].join("\n");
    expect(diceSource).not.toContain("Math.random");
    expect(diceSource).toContain("DICE_ROLLED");
    expect(diceSource).toContain("TAP TO ROLL");
    const table = readFileSync(join(root, "../src/play/PlayTable.tsx"), "utf8");
    expect(table).not.toContain("roll-btn");
    expect(table).toContain("canRoll");
    for (const face of [1, 2, 3, 4, 5, 6] as const) {
      expect(isDiceFace(face)).toBe(true);
      expect(DICE_FACE_TRANSFORM[face]).toContain("rotate");
    }
  });
});
