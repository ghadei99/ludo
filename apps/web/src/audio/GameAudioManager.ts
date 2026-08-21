import { cuesFromEvents, immediateCues, type AudioCue } from "./cues";
import {
  DEFAULT_AUDIO_PREFERENCES,
  loadAudioPreferences,
  saveAudioPreferences,
  type AudioPreferences,
} from "./preferences";
import {
  DICE_ROLL_SECONDS,
  playCapture,
  playCompletion,
  playDice,
  playGotiHome,
  playHomeColumn,
  playLand,
  playSixCancelled,
  playSpecialSix,
  playStack,
  playStar,
  playStep,
  playVictory,
  startBackgroundLoop,
} from "./synth";
import type { GameEvent } from "@natural-ludo/game-engine/client";

function audioContextConstructor(): (new () => AudioContext) | null {
  if (typeof globalThis === "undefined") {
    return null;
  }
  const host = globalThis as typeof globalThis & {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  return host.AudioContext ?? host.webkitAudioContext ?? null;
}

/**
 * Client-only audio. It must never be imported by the game engine or server.
 */
export class GameAudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private effects: GainNode | null = null;
  private loop: { stop: () => void } | null = null;
  private prefs: AudioPreferences = { ...DEFAULT_AUDIO_PREFERENCES };
  private storage: Pick<Storage, "getItem" | "setItem"> | null = null;

  attach(storage: Pick<Storage, "getItem" | "setItem">): void {
    this.storage = storage;
    this.prefs = loadAudioPreferences(storage);
    this.applyGains();
  }

  getPreferences(): AudioPreferences {
    return { ...this.prefs };
  }

  setPreferences(partial: Partial<AudioPreferences>): AudioPreferences {
    this.prefs = {
      ...this.prefs,
      ...partial,
    };
    if (this.storage) {
      saveAudioPreferences(this.storage, this.prefs);
    }
    this.applyGains();
    if (this.prefs.muted) {
      this.stopMusic();
    }
    return this.getPreferences();
  }

  async unlock(): Promise<void> {
    try {
      const ctx = this.ensureContext();
      if (ctx?.state === "suspended") {
        await ctx.resume();
      }
    } catch {
      return;
    }
  }

  startMusic(): void {
    if (this.prefs.muted) {
      return;
    }
    if (this.loop) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.music) {
      return;
    }
    this.loop = startBackgroundLoop(ctx, this.music);
  }

  stopMusic(): void {
    this.loop?.stop();
    this.loop = null;
  }

  playCue(cue: AudioCue): void {
    if (this.prefs.muted || this.prefs.effectsVolume <= 0) {
      return;
    }
    try {
      const ctx = this.ensureContext();
      if (!ctx || !this.effects) {
        return;
      }
      const dest = this.effects;
      if (cue === "dice") {
        playDice(ctx, dest);
      }
      if (cue === "step") {
        playStep(ctx, dest);
      }
      if (cue === "land" || cue === "movement") {
        playLand(ctx, dest);
      }
      if (cue === "stack") {
        playStack(ctx, dest);
      }
      if (cue === "star") {
        playStar(ctx, dest);
      }
      if (cue === "homeColumn") {
        playHomeColumn(ctx, dest);
      }
      if (cue === "gotiHome") {
        playGotiHome(ctx, dest);
      }
      if (cue === "capture") {
        playCapture(ctx, dest);
      }
      if (cue === "specialSix") {
        playSpecialSix(ctx, dest, DICE_ROLL_SECONDS);
      }
      if (cue === "sixCancelled") {
        playSixCancelled(ctx, dest, DICE_ROLL_SECONDS);
      }
      if (cue === "victory") {
        playVictory(ctx, dest);
      }
      if (cue === "completion") {
        this.stopMusic();
        playCompletion(ctx, dest);
      }
    } catch {
      return;
    }
  }

  playEvents(events: readonly GameEvent[]): void {
    for (const cue of immediateCues(cuesFromEvents(events))) {
      this.playCue(cue);
    }
  }

  dispose(): void {
    this.stopMusic();
    void this.ctx?.close();
    this.ctx = null;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx && this.master && this.music && this.effects) {
      return this.ctx;
    }
    const Ctor = audioContextConstructor();
    if (!Ctor) {
      return null;
    }
    const ctx = new Ctor();
    const master = ctx.createGain();
    const music = ctx.createGain();
    const effects = ctx.createGain();
    music.connect(master);
    effects.connect(master);
    master.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
    this.music = music;
    this.effects = effects;
    this.applyGains();
    return ctx;
  }

  private applyGains(): void {
    if (this.master) {
      this.master.gain.value = this.prefs.muted ? 0 : 1;
    }
    if (this.music) {
      this.music.gain.value = this.prefs.musicVolume;
    }
    if (this.effects) {
      this.effects.gain.value = this.prefs.effectsVolume;
    }
  }
}

export const gameAudio = new GameAudioManager();
