import { describe, expect, it } from "vitest";
import { applyAction, createGame } from "../src/index.js";
import { goti, mustRoll, mustSelect, newGame, place } from "./helpers.js";

function almostWon(state = newGame(), color = "red"): ReturnType<typeof newGame> {
  let next = state;
  next = place(next, `${color}-0`, { kind: "finished", color });
  next = place(next, `${color}-1`, { kind: "finished", color });
  next = place(next, `${color}-2`, { kind: "finished", color });
  next = place(next, `${color}-3`, { kind: "homeColumn", color, index: 4 });
  return next;
}

describe("victory", () => {
  it("one finished goti is not victory", () => {
    let state = place(newGame(), "red-0", { kind: "homeColumn", color: "red", index: 4 });
    state = mustSelect(mustRoll(state, 1), "red-0");
    expect(goti(state, "red-0").position.kind).toBe("finished");
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.winnerColor).toBeNull();
  });

  it("all four finished gotis ranks first and completes a 2-player game", () => {
    const result = applyAction(mustRoll(almostWon(), 1), { type: "SELECT_GOTI", gotiId: "red-3" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.status).toBe("COMPLETED");
      expect(result.state.phase).toBe("GAME_COMPLETE");
      expect(result.state.winnerColor).toBe("red");
      expect(result.state.ranking.map((entry) => entry.color)).toEqual(["red", "yellow"]);
      expect(result.events.some((event) => event.type === "PLAYER_WON")).toBe(true);
      expect(result.events.some((event) => event.type === "GAME_COMPLETED")).toBe(true);
    }
  });

  it("rejects further actions after the game is complete", () => {
    const result = applyAction(mustRoll(almostWon(), 1), { type: "SELECT_GOTI", gotiId: "red-3" });
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    const again = applyAction(result.state, { type: "ROLL_DICE" });
    expect(again.ok).toBe(false);
    if (!again.ok) {
      expect(again.error.code).toBe("GAME_COMPLETE");
    }
    const select = applyAction(result.state, { type: "SELECT_GOTI", gotiId: "red-3" });
    expect(select.ok).toBe(false);
  });

  it("continues after the first finisher in a 3-player game and skips their turns", () => {
    let state = createGame({ playerCount: 3, gameId: "rank-3" });
    state = almostWon(state, "red");
    const result = applyAction(mustRoll(state, 1), { type: "SELECT_GOTI", gotiId: "red-3" });
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.state.status).toBe("IN_PROGRESS");
    expect(result.state.ranking).toEqual([{ color: "red", place: 1, automatic: false }]);
    expect(result.state.players[result.state.currentPlayerIndex]?.color).toBe("green");
    const skipped = mustRoll(result.state, 3);
    expect(skipped.currentPlayerIndex).not.toBe(
      result.state.players.findIndex((player) => player.color === "red"),
    );
  });
});
