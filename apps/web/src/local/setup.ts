import { colorsForIndianPlayerCount } from "@natural-ludo/game-engine/client";

export type LocalPlayerCount = 2 | 3 | 4 | 5 | 6;

export type LocalSeat = {
  color: string;
  displayName: string;
};

export type LocalSetup = {
  playerCount: LocalPlayerCount;
  names: string[];
};

export const LOCAL_SETUP_KEY = "natural-ludo.local-setup.v1";

export const SETUP_COLOR_MARK: Record<string, string> = {
  red: "🔴",
  green: "🟢",
  yellow: "🟡",
  blue: "🔵",
  orange: "🟠",
  purple: "🟣",
};

export function isLocalPlayerCount(value: number): value is LocalPlayerCount {
  return value === 2 || value === 3 || value === 4 || value === 5 || value === 6;
}

export function defaultPlayerNames(playerCount: LocalPlayerCount): string[] {
  return Array.from({ length: playerCount }, (_, index) => `Player ${index + 1}`);
}

export function normalizePlayerName(name: string, index: number): string {
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed : `Player ${index + 1}`;
}

export function buildLocalSeats(setup: LocalSetup): LocalSeat[] {
  if (!isLocalPlayerCount(setup.playerCount)) {
    throw new Error("Player count must be between 2 and 6.");
  }
  const colors = colorsForIndianPlayerCount(setup.playerCount);
  if (colors.length !== setup.playerCount) {
    throw new Error("Color assignment must match player count.");
  }
  const names = setup.names.slice(0, setup.playerCount);
  while (names.length < setup.playerCount) {
    names.push(`Player ${names.length + 1}`);
  }
  return colors.map((color, index) => ({
    color,
    displayName: normalizePlayerName(names[index] ?? "", index),
  }));
}

export function saveLocalSetup(storage: Pick<Storage, "setItem">, setup: LocalSetup): void {
  storage.setItem(LOCAL_SETUP_KEY, JSON.stringify(setup));
}

export function loadLocalSetup(storage: Pick<Storage, "getItem">): LocalSetup | null {
  const raw = storage.getItem(LOCAL_SETUP_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as LocalSetup;
    if (!isLocalPlayerCount(parsed.playerCount) || !Array.isArray(parsed.names)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
