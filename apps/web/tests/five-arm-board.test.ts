import { describe, expect, it } from "vitest";
import { createGame } from "@natural-ludo/game-engine/client";
import {
  INDIAN_FIVE_ARM_SAFE_INDICES,
  INDIAN_FIVE_ARM_START_INDEX,
} from "@natural-ludo/game-engine/client";
import { clipsFromEvents, displayCellsForClip } from "../src/board/motion";
import { TRACK_CELLS, positionToCell, stackOffset } from "../src/board/geometry";
import {
  FIVE_ARM_COLORS,
  FIVE_ARM_HOME_COLUMNS,
  FIVE_ARM_SIZE,
  FIVE_ARM_TRACK_CELLS,
  FIVE_ARM_YARD_SLOTS,
  SHOW_FIVE_ARM_TRACK_INDICES,
  fiveArmPositionToCell,
} from "../src/board/fiveArmGeometry";
import { visualMapForBoard } from "../src/board/visualMap";
import { buildLocalSeats, defaultPlayerNames, isLocalPlayerCount } from "../src/local/setup";
import type { GameEvent } from "@natural-ludo/game-engine/client";

function center(cell: { x: number; y: number }) {
  return { x: cell.x + 0.5, y: cell.y + 0.5 };
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

describe("5-player setup", () => {
  it("collects five family names including orange", () => {
    expect(isLocalPlayerCount(5)).toBe(true);
    expect(isLocalPlayerCount(6)).toBe(true);
    expect(defaultPlayerNames(5)).toEqual(["Player 1", "Player 2", "Player 3", "Player 4", "Player 5"]);
    const seats = buildLocalSeats({
      playerCount: 5,
      names: ["Chandra", "Mom", "Brother", "Dad", "Sister"],
    });
    expect(seats.map((seat) => seat.color)).toEqual(["blue", "red", "green", "yellow", "orange"]);
    expect(seats.map((seat) => seat.displayName)).toEqual(["Chandra", "Mom", "Brother", "Dad", "Sister"]);
  });
});

describe("board selection", () => {
  it("keeps the four-arm visual map for 2/3/4 players", () => {
    for (const playerCount of [2, 3, 4] as const) {
      const game = createGame({ playerCount, gameId: `ui-${playerCount}` });
      const map = visualMapForBoard(game.board);
      expect(map.kind).toBe("four-arm");
      expect(game.board.trackLength).toBe(52);
      expect(TRACK_CELLS).toHaveLength(52);
      expect(map.positionToCell({ kind: "track", index: 0 })).toEqual(positionToCell({ kind: "track", index: 0 }));
    }
  });

  it("selects the radial visual map for five and six players", () => {
    const game = createGame({ playerCount: 5, gameId: "ui-5" });
    const map = visualMapForBoard(game.board);
    expect(map.kind).toBe("radial");
    expect(game.board.trackLength).toBe(65);
    const six = createGame({ playerCount: 6, gameId: "ui-6" });
    expect(visualMapForBoard(six.board).kind).toBe("radial");
    expect(six.board.trackLength).toBe(78);
  });
});

describe("five-arm visual mapping", () => {
  it("maps all 65 engine track indices to distinct visual cells", () => {
    expect(FIVE_ARM_TRACK_CELLS).toHaveLength(65);
    const keys = new Set(FIVE_ARM_TRACK_CELLS.map((cell) => `${cell.x.toFixed(4)}:${cell.y.toFixed(4)}`));
    expect(keys.size).toBe(65);
    expect(SHOW_FIVE_ARM_TRACK_INDICES).toBe(false);
  });

  it("places every start, star, home column, yard slot, and finish", () => {
    for (const color of FIVE_ARM_COLORS) {
      const start = INDIAN_FIVE_ARM_START_INDEX[color];
      expect(fiveArmPositionToCell({ kind: "track", index: start })).toEqual(FIVE_ARM_TRACK_CELLS[start]);
      expect(FIVE_ARM_HOME_COLUMNS[color]).toHaveLength(5);
      expect(FIVE_ARM_YARD_SLOTS[color]).toHaveLength(4);
      expect(fiveArmPositionToCell({ kind: "homeColumn", color, index: 0 })).toEqual(FIVE_ARM_HOME_COLUMNS[color]?.[0]);
      expect(fiveArmPositionToCell({ kind: "yard", color, slot: 0 })).toEqual(FIVE_ARM_YARD_SLOTS[color]?.[0]);
      expect(fiveArmPositionToCell({ kind: "finished", color })).not.toBeNull();
    }
    for (const index of INDIAN_FIVE_ARM_SAFE_INDICES) {
      expect(FIVE_ARM_TRACK_CELLS[index]).toBeDefined();
    }
  });

  it("walks consecutive track cells without skipping or teleporting", () => {
    const lengths: number[] = [];
    for (let index = 0; index < 65; index += 1) {
      const here = FIVE_ARM_TRACK_CELLS[index];
      const next = FIVE_ARM_TRACK_CELLS[(index + 1) % 65];
      if (!here || !next) {
        throw new Error("missing track cell");
      }
      lengths.push(distance(center(here), center(next)));
    }
    const min = Math.min(...lengths);
    const max = Math.max(...lengths);
    expect(min).toBeGreaterThan(0.45);
    expect(max).toBeLessThan(1.15);
    expect(max - min).toBeLessThan(0.35);
  });

  it("keeps yards and homes from sitting on the shared track", () => {
    const centerPoint = { x: FIVE_ARM_SIZE / 2, y: FIVE_ARM_SIZE / 2 };
    let homeTrack = 99;
    let yardTrack = 99;
    for (const color of FIVE_ARM_COLORS) {
      for (const home of FIVE_ARM_HOME_COLUMNS[color] ?? []) {
        for (const track of FIVE_ARM_TRACK_CELLS) {
          homeTrack = Math.min(homeTrack, distance(center(home), center(track)));
        }
      }
      for (const yard of FIVE_ARM_YARD_SLOTS[color] ?? []) {
        for (const track of FIVE_ARM_TRACK_CELLS) {
          yardTrack = Math.min(yardTrack, distance(center(yard), center(track)));
        }
        expect(distance(center(yard), centerPoint)).toBeGreaterThan(7.4);
      }
    }
    expect(homeTrack).toBeGreaterThan(0.55);
    expect(yardTrack).toBeGreaterThan(1.1);
  });

  it("keeps home columns private and converging toward the center", () => {
    const centerPoint = { x: FIVE_ARM_SIZE / 2, y: FIVE_ARM_SIZE / 2 };
    for (const color of FIVE_ARM_COLORS) {
      const column = FIVE_ARM_HOME_COLUMNS[color] ?? [];
      const first = distance(center(column[0]!), centerPoint);
      const last = distance(center(column[4]!), centerPoint);
      expect(last).toBeLessThan(first);
      for (const other of FIVE_ARM_COLORS) {
        if (other === color) {
          continue;
        }
        expect(FIVE_ARM_HOME_COLUMNS[other]?.[2]).not.toEqual(column[2]);
      }
    }
  });

  it("places every goti from a 5-player game onto the pentagonal map", () => {
    const game = createGame({ playerCount: 5, gameId: "place-5" });
    const map = visualMapForBoard(game.board);
    expect(game.gotis).toHaveLength(20);
    for (const goti of game.gotis) {
      expect(map.positionToCell(goti.position)).not.toBeNull();
    }
  });

  it("animates engine paths and captures on five-arm coordinates", () => {
    const toCell = fiveArmPositionToCell;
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
    const from = toCell({ kind: "track", index: 0 })!;
    const steps = displayCellsForClip(from, clips[0]!, toCell);
    expect(steps.length).toBeGreaterThan(4);
    expect(steps[steps.length - 1]).toEqual(toCell({ kind: "track", index: 4 }));

    const capture: GameEvent[] = [
      {
        type: "GOTI_CAPTURED",
        capturedGotiId: "orange-0",
        byGotiId: "red-0",
        returnedTo: { kind: "yard", color: "orange", slot: 0 },
      },
    ];
    const back = displayCellsForClip(toCell({ kind: "track", index: 4 })!, clipsFromEvents(capture)[0]!, toCell);
    expect(back[back.length - 1]).toEqual(toCell({ kind: "yard", color: "orange", slot: 0 }));
  });

  it("offsets stacked gotis instead of hiding them", () => {
    const a = stackOffset(0, 2);
    const b = stackOffset(1, 2);
    expect(a).not.toEqual(b);
    expect(stackOffset(0, 1)).toEqual({ x: 0, y: 0 });
  });
});
