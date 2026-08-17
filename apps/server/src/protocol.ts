import type { GameEvent, GameState } from "@natural-ludo/game-engine";

export type RoomStatus = "WAITING" | "PLAYING" | "COMPLETED";

export type Seat = {
  playerId: string;
  playerToken: string;
  displayName: string;
  color: string;
  connected: boolean;
};

export type Room = {
  code: string;
  hostPlayerId: string;
  maxPlayers: number;
  seats: Seat[];
  status: RoomStatus;
  game: GameState | null;
  revision: number;
};

export type PublicSeat = Omit<Seat, "playerToken">;

export type RoomSnapshot = {
  code: string;
  hostPlayerId: string;
  maxPlayers: number;
  seats: PublicSeat[];
  status: RoomStatus;
  game: GameState | null;
  revision: number;
  you: PublicSeat;
  rolls: import("./persistence/rollStore.js").DiceRollRecord[];
};

export type CommandResult =
  | { ok: true; room: Room; events: GameEvent[]; you: Seat }
  | { ok: false; error: string; code: string };

export const CLIENT_MESSAGES = {
  createRoom: "createRoom",
  joinRoom: "joinRoom",
  rejoinRoom: "rejoinRoom",
  sync: "sync",
  startGame: "startGame",
  rollDice: "rollDice",
  selectGoti: "selectGoti",
} as const;

export const SERVER_MESSAGES = {
  snapshot: "snapshot",
  events: "events",
  error: "error",
} as const;
