export type AudioPreferences = {
  muted: boolean;
  musicVolume: number;
  effectsVolume: number;
};

export const AUDIO_PREFS_KEY = "natural-ludo.audio.v1";

export const DEFAULT_AUDIO_PREFERENCES: AudioPreferences = {
  muted: false,
  musicVolume: 0.32,
  effectsVolume: 0.7,
};

export type PreferenceStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function clampVolume(value: number): number {
  if (Number.isNaN(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

export function loadAudioPreferences(storage: PreferenceStorage): AudioPreferences {
  const raw = storage.getItem(AUDIO_PREFS_KEY);
  if (!raw) {
    return { ...DEFAULT_AUDIO_PREFERENCES };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<AudioPreferences>;
    return {
      muted: Boolean(parsed.muted),
      musicVolume: clampVolume(typeof parsed.musicVolume === "number" ? parsed.musicVolume : DEFAULT_AUDIO_PREFERENCES.musicVolume),
      effectsVolume: clampVolume(
        typeof parsed.effectsVolume === "number" ? parsed.effectsVolume : DEFAULT_AUDIO_PREFERENCES.effectsVolume,
      ),
    };
  } catch {
    return { ...DEFAULT_AUDIO_PREFERENCES };
  }
}

export function saveAudioPreferences(storage: PreferenceStorage, prefs: AudioPreferences): void {
  storage.setItem(
    AUDIO_PREFS_KEY,
    JSON.stringify({
      muted: prefs.muted,
      musicVolume: clampVolume(prefs.musicVolume),
      effectsVolume: clampVolume(prefs.effectsVolume),
    }),
  );
}
