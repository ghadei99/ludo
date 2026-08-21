export type Color = string;

export type DiceFace = 1 | 2 | 3 | 4 | 5 | 6;

export type GotiIndex = 0 | 1 | 2 | 3;

export type Position =
  | { kind: "yard"; color: Color; slot: GotiIndex }
  | { kind: "track"; index: number }
  | { kind: "homeColumn"; color: Color; index: number }
  | { kind: "finished"; color: Color };

export type GeometryStatus = "finalized" | "placeholder_for_tests_only";

export type BoardConfig = {
  id: string;
  playerCount: number;
  colors: readonly Color[];
  trackLength: number;
  homeColumnLength: number;
  startIndex: Readonly<Record<string, number>>;
  lastTrackIndex: Readonly<Record<string, number>>;
  safeTrackIndices: readonly number[];
  geometryStatus: GeometryStatus;
  notes?: string;
};

export type RulesetId = "NaturalLudoIndianV1";

export type Ruleset = {
  id: RulesetId;
  version: 1;
  gotisPerPlayer: 4;
  requireSixToEnter: boolean;
  extraTurnOnSix: boolean;
  extraTurnOnCapture: boolean;
  thirdConsecutiveSixVoidsTurn: boolean;
  exactFinish: boolean;
  groupsProtectFromCapture: boolean;
  opponentsMayPassThroughGroups: boolean;
  autoMoveSingleLegalGoti: false;
};

export type GamePhase =
  | "WAITING_FOR_ROLL"
  | "MOVE_SELECTION"
  | "GAME_COMPLETE";

export type Player = {
  color: Color;
};

export type Goti = {
  id: string;
  color: Color;
  index: GotiIndex;
  position: Position;
};

export type GameStatus = "IN_PROGRESS" | "COMPLETED";

export type RankingEntry = {
  color: Color;
  place: number;
  automatic: boolean;
};

export type GameState = {
  gameId: string;
  ruleset: Ruleset;
  board: BoardConfig;
  players: readonly Player[];
  gotis: readonly Goti[];
  currentPlayerIndex: number;
  turnNumber: number;
  phase: GamePhase;
  consecutiveSixCount: number;
  /** Board position before the first roll in the current consecutive-six streak. */
  sixStreakStartGotis: readonly Goti[] | null;
  currentDice: DiceFace | null;
  legalGotiIds: readonly string[];
  status: GameStatus;
  winnerColor: Color | null;
  ranking: readonly RankingEntry[];
};

export type GameEvent =
  | { type: "DICE_ROLLED"; playerColor: Color; result: DiceFace; turnNumber: number }
  | { type: "THIRD_SIX_VOIDED"; playerColor: Color; sixCount: number; turnNumber: number }
  | { type: "GOTI_ENTERED_BOARD"; gotiId: string; path: Position[] }
  | { type: "GOTI_MOVED"; gotiId: string; path: Position[] }
  | { type: "GOTI_CAPTURED"; capturedGotiId: string; byGotiId: string; returnedTo: Position }
  | { type: "GOTI_FINISHED"; gotiId: string }
  | { type: "EXTRA_TURN_GRANTED"; playerColor: Color; reason: "six" | "capture" | "six_and_capture" }
  | { type: "TURN_CHANGED"; fromColor: Color; toColor: Color; turnNumber: number }
  | { type: "PLAYER_WON"; color: Color }
  | { type: "PLAYER_FINISHED"; color: Color; place: number; automatic: boolean }
  | { type: "GAME_COMPLETED"; winnerColor: Color; ranking: readonly RankingEntry[] };

export type Action =
  | { type: "ROLL_DICE" }
  | { type: "SELECT_GOTI"; gotiId: string };

export type EngineErrorCode =
  | "WRONG_PHASE"
  | "GAME_COMPLETE"
  | "NOT_YOUR_GOTI"
  | "ILLEGAL_GOTI"
  | "INVALID_DICE"
  | "INVALID_BOARD"
  | "UNSUPPORTED_PLAYER_COUNT"
  | "GEOMETRY_NOT_FINALIZED"
  | "UNSUPPORTED_ACTION";

export type EngineError = {
  code: EngineErrorCode;
  message: string;
};

export type EngineResult =
  | { ok: true; state: GameState; events: GameEvent[] }
  | { ok: false; state: GameState; error: EngineError };

export type LegalMove = {
  gotiId: string;
  dice: DiceFace;
  path: Position[];
  capturesGotiIds: string[];
  entersBoard: boolean;
  finishes: boolean;
};
