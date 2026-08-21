import type { Goti, Position } from "@natural-ludo/game-engine/client";

function positionKey(position: Position): string {
  switch (position.kind) {
    case "yard": return `yard:${position.color}:${position.slot}`;
    case "track": return `track:${position.index}`;
    case "homeColumn": return `home:${position.color}:${position.index}`;
    case "finished": return `finished:${position.color}`;
  }
}

export function soleLegalGotiId(legalGotiIds: readonly string[], gotis: readonly Goti[] = []): string | null {
  if (legalGotiIds.length === 1) {
    return legalGotiIds[0] ?? null;
  }
  if (legalGotiIds.length === 0 || gotis.length === 0) return null;
  const legal = new Set(legalGotiIds);
  const choices = new Map<string, string>();
  for (const goti of gotis) {
    if (!legal.has(goti.id)) continue;
    const key = positionKey(goti.position);
    if (!choices.has(key)) choices.set(key, goti.id);
  }
  return choices.size === 1 ? choices.values().next().value ?? null : null;
}
