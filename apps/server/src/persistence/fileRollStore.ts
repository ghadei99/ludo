import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import type { DiceRollRecord, RollStore } from "./rollStore.js";

/**
 * Append-only JSONL roll log for local/dev persistence.
 * Postgres/Neon is not configured yet; replace this store for production durability across hosts.
 */
export class FileRollStore implements RollStore {
  constructor(private readonly filePath: string) {
    mkdirSync(dirname(filePath), { recursive: true });
    if (!existsSync(filePath)) {
      appendFileSync(filePath, "");
    }
  }

  append(record: DiceRollRecord): void {
    appendFileSync(this.filePath, `${JSON.stringify(record)}\n`, { encoding: "utf8" });
  }

  listByGame(gameId: string): DiceRollRecord[] {
    if (!existsSync(this.filePath)) {
      return [];
    }
    const raw = readFileSync(this.filePath, "utf8");
    const records: DiceRollRecord[] = [];
    for (const line of raw.split("\n")) {
      if (!line.trim()) {
        continue;
      }
      const parsed = JSON.parse(line) as DiceRollRecord;
      if (parsed.gameId === gameId) {
        records.push(parsed);
      }
    }
    return records;
  }
}
