import { assertBoardMatchesPlayerCount, getDefaultBoardConfig } from "../board/indianFourArm.js";
import { isValidPosition, yardPosition } from "../board/path.js";
import { NATURAL_LUDO_INDIAN_V1 } from "../rules/naturalLudoIndianV1.js";
import type { BoardConfig, GameState, Goti, GotiIndex, Ruleset } from "./types.js";

export type CreateGameOptions = {
  playerCount: number;
  board?: BoardConfig;
  ruleset?: Ruleset;
  gameId?: string;
  allowPlaceholderBoard?: boolean;
};

export function createGame(options: CreateGameOptions): GameState {
  const { playerCount } = options;
  if (playerCount < 2 || playerCount > 6) {
    throw Object.assign(new Error("Player count must be between 2 and 6."), {
      code: "UNSUPPORTED_PLAYER_COUNT" as const,
    });
  }

  const board = options.board ?? getDefaultBoardConfig(playerCount);
  assertBoardMatchesPlayerCount(board, playerCount);

  if (board.geometryStatus === "placeholder_for_tests_only" && options.allowPlaceholderBoard !== true) {
    throw Object.assign(
      new Error("Placeholder 6-player geometry cannot be used in a real game. Finalize BoardConfig first."),
      { code: "GEOMETRY_NOT_FINALIZED" as const },
    );
  }

  const ruleset = options.ruleset ?? NATURAL_LUDO_INDIAN_V1;
  const players = board.colors.map((color) => ({ color }));
  const slots: GotiIndex[] = [0, 1, 2, 3];
  const gotis: Goti[] = [];
  for (const player of players) {
    for (const slot of slots) {
      const position = yardPosition(player.color, slot);
      if (!isValidPosition(position, player.color, board)) {
        throw new Error("Invalid initial yard position");
      }
      gotis.push({
        id: `${player.color}-${slot}`,
        color: player.color,
        index: slot,
        position,
      });
    }
  }

  return {
    gameId: options.gameId ?? "natural-ludo-game",
    ruleset,
    board,
    players,
    gotis,
    currentPlayerIndex: 0,
    turnNumber: 1,
    phase: "WAITING_FOR_ROLL",
    consecutiveSixCount: 0,
    sixStreakStartGotis: null,
    currentDice: null,
    legalGotiIds: [],
    status: "IN_PROGRESS",
    winnerColor: null,
    ranking: [],
  };
}
