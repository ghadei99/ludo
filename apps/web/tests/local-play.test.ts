import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { applyGeneratedRoll, createGame, selectGoti } from "@natural-ludo/game-engine/client";
import { buildLocalSeats, defaultPlayerNames, isLocalPlayerCount } from "../src/local/setup";
import { handoffFromEvents } from "../src/local/handoff";
import { rollLocalD6 } from "../src/local/rollLocalD6";
import { soleLegalGotiId } from "../src/play/autoMove";
import { noticeFromEvents } from "../src/play/notices";

describe("local player setup", () => {
  it("assigns red and yellow for 2 players", () => {
    const seats = buildLocalSeats({ playerCount: 2, names: ["Me", "Brother"] });
    expect(seats.map((seat) => seat.color)).toEqual(["red", "yellow"]);
    expect(seats.map((seat) => seat.displayName)).toEqual(["Me", "Brother"]);
  });

  it("assigns red, green, yellow for 3 players", () => {
    const seats = buildLocalSeats({ playerCount: 3, names: ["Me", "Mom", "Brother"] });
    expect(seats.map((seat) => seat.color)).toEqual(["red", "green", "yellow"]);
  });

  it("assigns red, green, yellow, blue for 4 players", () => {
    const seats = buildLocalSeats({ playerCount: 4, names: ["Me", "Mom", "Brother", "Dad"] });
    expect(seats.map((seat) => seat.color)).toEqual(["red", "green", "yellow", "blue"]);
    expect(seats[3]?.displayName).toBe("Dad");
  });

  it("fills blank names with Player N and rejects invalid counts", () => {
    expect(defaultPlayerNames(4)).toEqual(["Player 1", "Player 2", "Player 3", "Player 4"]);
    expect(buildLocalSeats({ playerCount: 2, names: ["  ", ""] }).map((seat) => seat.displayName)).toEqual([
      "Player 1",
      "Player 2",
    ]);
    expect(isLocalPlayerCount(1)).toBe(false);
    expect(isLocalPlayerCount(5)).toBe(true);
    expect(isLocalPlayerCount(6)).toBe(true);
  });

  it("assigns the reference-board seat order for 5 players", () => {
    const seats = buildLocalSeats({
      playerCount: 5,
      names: ["Chandra", "Mom", "Brother", "Dad", "Sister"],
    });
    expect(seats.map((seat) => seat.color)).toEqual(["blue", "red", "green", "yellow", "orange"]);
    expect(seats[4]?.displayName).toBe("Sister");
  });
});

describe("local dice", () => {
  it("returns only 1–6 and never uses Math.random or game state", () => {
    const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/local/rollLocalD6.ts"), "utf8");
    expect(source).not.toContain("Math.random");
    expect(source).toContain("getRandomValues");
    expect(source).toContain("export function rollLocalD6()");
    expect(source).not.toMatch(/player|goti|winner|streak|board|score|comeback/i);
    for (let i = 0; i < 40; i += 1) {
      const face = rollLocalD6();
      expect(face).toBeGreaterThanOrEqual(1);
      expect(face).toBeLessThanOrEqual(6);
    }
  });
});

describe("turn transitions", () => {
  it("asks to pass the iPad only when the turn actually ends", () => {
    expect(handoffFromEvents([{ type: "EXTRA_TURN_GRANTED", playerColor: "red", reason: "six" }])).toEqual({
      kind: "extra",
      reason: "six",
    });
    expect(handoffFromEvents([{ type: "EXTRA_TURN_GRANTED", playerColor: "red", reason: "capture" }])?.kind).toBe("extra");
    expect(
      handoffFromEvents([
        { type: "TURN_CHANGED", fromColor: "red", toColor: "yellow", turnNumber: 2 },
      ]),
    ).toEqual({ kind: "pass", fromColor: "red", toColor: "yellow" });
  });

  it("does not pass when a six grants another roll, and does pass after a non-six move", () => {
    const start = createGame({ playerCount: 2, gameId: "local-turn" });
    const six = applyGeneratedRoll(start, 6);
    expect(six.ok).toBe(true);
    if (!six.ok) {
      return;
    }
    const entered = selectGoti(six.state, "red-0");
    expect(entered.ok).toBe(true);
    if (!entered.ok) {
      return;
    }
    expect(handoffFromEvents(entered.events)?.kind).toBe("extra");
    expect(entered.state.currentPlayerIndex).toBe(0);

    const four = applyGeneratedRoll(entered.state, 4);
    expect(four.ok).toBe(true);
    if (!four.ok || four.state.phase !== "MOVE_SELECTION") {
      return;
    }
    const moved = selectGoti(four.state, "red-0");
    expect(moved.ok).toBe(true);
    if (!moved.ok) {
      return;
    }
    expect(handoffFromEvents(moved.events)?.kind).toBe("pass");
    expect(moved.state.currentPlayerIndex).toBe(1);
  });
});

describe("auto-move presentation", () => {
  it("auto-selects only when exactly one legal goti exists", () => {
    expect(soleLegalGotiId([])).toBeNull();
    expect(soleLegalGotiId(["red-0", "red-1"])).toBeNull();
    expect(soleLegalGotiId(["red-0"])).toBe("red-0");
  });

  it("treats legal gotis stacked on one square as one automatic choice", () => {
    const game = createGame({ playerCount: 2, gameId: "stack-auto" });
    const gotis = game.gotis.map((goti) =>
      ["red-0", "red-1", "red-2"].includes(goti.id)
        ? { ...goti, position: { kind: "track" as const, index: 7 } }
        : goti,
    );
    expect(soleLegalGotiId(["red-0", "red-1", "red-2"], gotis)).toBe("red-0");
  });

  it("keeps separate legal positions as a manual choice", () => {
    const game = createGame({ playerCount: 2, gameId: "separate-auto" });
    const gotis = game.gotis.map((goti) =>
      goti.id === "red-0"
        ? { ...goti, position: { kind: "track" as const, index: 7 } }
        : goti.id === "red-1"
          ? { ...goti, position: { kind: "track" as const, index: 8 } }
          : goti,
    );
    expect(soleLegalGotiId(["red-0", "red-1"], gotis)).toBeNull();
  });
});

describe("turn notices", () => {
  it("explains extra rolls, third 6, and no-move without a pass popup", () => {
    expect(noticeFromEvents([{ type: "EXTRA_TURN_GRANTED", playerColor: "red", reason: "six" }], { red: "Me" })?.text).toBe(
      "Extra roll",
    );
    expect(
      noticeFromEvents(
        [
          { type: "DICE_ROLLED", playerColor: "red", result: 4, turnNumber: 3 },
          { type: "THIRD_SIX_VOIDED", playerColor: "red", sixCount: 3, turnNumber: 3 },
        ],
        { red: "Me" },
      )?.text,
    ).toBe("3 sixes cancelled — play 4");
    expect(
      noticeFromEvents([{ type: "TURN_CHANGED", fromColor: "red", toColor: "yellow", turnNumber: 2 }], {
        yellow: "Brother",
      }),
    ).toBeNull();
    expect(
      noticeFromEvents(
        [
          { type: "DICE_ROLLED", playerColor: "red", result: 2, turnNumber: 1 },
          { type: "TURN_CHANGED", fromColor: "red", toColor: "yellow", turnNumber: 2 },
        ],
        { yellow: "Brother" },
      )?.text,
    ).toBe("No legal move");
  });
});
