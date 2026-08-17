import type { Ruleset } from "../state/types.js";

export const NATURAL_LUDO_INDIAN_V1: Ruleset = {
  id: "NaturalLudoIndianV1",
  version: 1,
  gotisPerPlayer: 4,
  requireSixToEnter: true,
  extraTurnOnSix: true,
  extraTurnOnCapture: true,
  thirdConsecutiveSixVoidsTurn: true,
  exactFinish: true,
  groupsProtectFromCapture: true,
  opponentsMayPassThroughGroups: true,
  autoMoveSingleLegalGoti: false,
};

export function createRuleset(overrides: Partial<Omit<Ruleset, "id" | "version" | "gotisPerPlayer" | "autoMoveSingleLegalGoti">> = {}): Ruleset {
  return {
    ...NATURAL_LUDO_INDIAN_V1,
    ...overrides,
    id: "NaturalLudoIndianV1",
    version: 1,
    gotisPerPlayer: 4,
    autoMoveSingleLegalGoti: false,
  };
}
