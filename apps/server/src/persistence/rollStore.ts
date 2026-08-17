import type { DiceFace } from "@natural-ludo/game-engine";

export const ROLL_ENTROPY_SOURCE = "node:crypto.randomInt" as const;

export type DiceRollRecord = {
  rollId: string;
  gameId: string;
  turnNumber: number;
  playerId: string;
  result: DiceFace;
  createdAt: string;
  entropySource: typeof ROLL_ENTROPY_SOURCE;
};

export interface RollStore {
  append(record: DiceRollRecord): void;
  listByGame(gameId: string): DiceRollRecord[];
}
