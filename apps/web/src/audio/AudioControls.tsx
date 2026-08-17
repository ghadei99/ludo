"use client";

import type { AudioPreferences } from "./preferences";

type Props = {
  prefs: AudioPreferences;
  onChange: (partial: Partial<AudioPreferences>) => void;
  onUnlock: () => void;
};

export function AudioControls({ prefs, onChange, onUnlock }: Props) {
  return (
    <div className="audio-controls" onPointerDown={onUnlock}>
      <button type="button" className="menu-item" onClick={() => onChange({ muted: !prefs.muted })}>
        {prefs.muted ? "Unmute" : "Mute"}
      </button>
      <label>
        Music
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={prefs.musicVolume}
          aria-label="Music volume"
          onChange={(event) => onChange({ musicVolume: Number(event.target.value) })}
        />
      </label>
      <label>
        Effects
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={prefs.effectsVolume}
          aria-label="Effects volume"
          onChange={(event) => onChange({ effectsVolume: Number(event.target.value) })}
        />
      </label>
    </div>
  );
}
