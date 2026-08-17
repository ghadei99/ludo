import type { DiceRollRecord, RollStore } from "./rollStore.js";

export class MemoryRollStore implements RollStore {
  private readonly records: DiceRollRecord[] = [];

  append(record: DiceRollRecord): void {
    this.records.push(record);
  }

  listByGame(gameId: string): DiceRollRecord[] {
    return this.records.filter((record) => record.gameId === gameId);
  }
}
