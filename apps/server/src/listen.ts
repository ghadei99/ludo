import { join } from "node:path";
import { createGameServer } from "./createGameServer.js";
import { FileRollStore } from "./persistence/fileRollStore.js";

const port = Number(process.env.PORT ?? 3001);
const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:3000";
const rollLogPath = process.env.ROLL_LOG_PATH ?? join(process.cwd(), "data", "rolls.jsonl");
const { httpServer } = createGameServer({
  corsOrigin,
  rollStore: new FileRollStore(rollLogPath),
});

httpServer.listen(port, () => {
  process.stdout.write(`Natural Ludo game server on ${port}\n`);
  process.stdout.write(`Append-only roll log: ${rollLogPath}\n`);
});
