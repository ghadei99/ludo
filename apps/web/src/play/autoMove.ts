export function soleLegalGotiId(legalGotiIds: readonly string[]): string | null {
  if (legalGotiIds.length === 1) {
    return legalGotiIds[0] ?? null;
  }
  return null;
}
