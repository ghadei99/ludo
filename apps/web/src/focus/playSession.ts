export type PlaySession = {
  roomCode: string;
  playerId: string;
  playerToken: string;
  gameId: string | null;
  revision: number;
};

export const SESSION_KEY_PREFIX = "natural-ludo.play-session.v1:";

export type SessionStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export function sessionKey(roomCode: string): string {
  return `${SESSION_KEY_PREFIX}${roomCode.toUpperCase()}`;
}

export function savePlaySession(storage: SessionStorage, session: PlaySession): void {
  storage.setItem(sessionKey(session.roomCode), JSON.stringify(session));
}

export function loadPlaySession(storage: SessionStorage, roomCode: string): PlaySession | null {
  const raw = storage.getItem(sessionKey(roomCode));
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as PlaySession;
    if (!parsed.playerToken || !parsed.playerId || !parsed.roomCode) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPlaySession(storage: SessionStorage, roomCode: string): void {
  storage.removeItem(sessionKey(roomCode));
}
