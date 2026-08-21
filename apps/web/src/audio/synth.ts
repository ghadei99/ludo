/**
 * Original Web Audio patches for Natural Ludo.
 * Synthesized in-browser. Not sampled from copyrighted recordings.
 * Math.random here is only for noise texture, never for dice faces or game outcomes.
 */

function tone(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  start: number,
  duration: number,
  gain = 0.12,
  type: OscillatorType = "triangle",
) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp);
  amp.connect(dest);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noiseBurst(
  ctx: AudioContext,
  dest: AudioNode,
  start: number,
  duration: number,
  gain: number,
  frequency: number,
  type: BiquadFilterType = "bandpass",
) {
  const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(dest);
  source.start(start);
  source.stop(start + duration + 0.02);
}

/** Matches the visual tumble in useServerDice (SETTLE_MS). */
export const DICE_ROLL_SECONDS = 0.82;

export function playDice(ctx: AudioContext, dest: AudioNode): void {
  const start = ctx.currentTime;
  noiseBurst(ctx, dest, start, 0.035, 0.16, 2400, "highpass");
  tone(ctx, dest, 190, start, 0.04, 0.05, "triangle");
  const rattles = [0.07, 0.16, 0.26, 0.38, 0.5, 0.61, 0.7];
  rattles.forEach((offset, index) => {
    const t = start + offset;
    noiseBurst(ctx, dest, t, 0.045, 0.11 - index * 0.008, 1400 + index * 90, "bandpass");
    tone(ctx, dest, 210 + index * 12, t, 0.04, 0.035, "triangle");
  });
  const clack = start + 0.78;
  noiseBurst(ctx, dest, clack, 0.05, 0.2, 900, "lowpass");
  tone(ctx, dest, 140, clack, 0.07, 0.1, "triangle");
  tone(ctx, dest, 90, clack, 0.08, 0.06, "sine");
}

export function playStep(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  noiseBurst(ctx, dest, t, 0.028, 0.07, 1100, "bandpass");
  tone(ctx, dest, 240, t, 0.04, 0.035, "triangle");
}

export function playLand(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  noiseBurst(ctx, dest, t, 0.04, 0.09, 800, "lowpass");
  tone(ctx, dest, 196, t, 0.06, 0.05, "triangle");
}

export function playMovement(ctx: AudioContext, dest: AudioNode): void {
  playLand(ctx, dest);
}

export function playStack(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  noiseBurst(ctx, dest, t, 0.05, 0.12, 700, "lowpass");
  tone(ctx, dest, 174, t, 0.07, 0.07, "triangle");
  tone(ctx, dest, 220, t + 0.05, 0.08, 0.05, "triangle");
}

export function playStar(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  tone(ctx, dest, 784, t, 0.1, 0.045, "sine");
  tone(ctx, dest, 1174, t + 0.06, 0.14, 0.04, "sine");
}

export function playHomeColumn(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  tone(ctx, dest, 523.25, t, 0.12, 0.06, "sine");
  tone(ctx, dest, 659.25, t + 0.09, 0.14, 0.055, "triangle");
}

export function playGotiHome(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  tone(ctx, dest, 523.25, t, 0.14, 0.08, "triangle");
  tone(ctx, dest, 659.25, t + 0.1, 0.16, 0.08, "triangle");
  tone(ctx, dest, 783.99, t + 0.2, 0.22, 0.07, "sine");
}

export function playCapture(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  noiseBurst(ctx, dest, t, 0.06, 0.16, 420, "lowpass");
  tone(ctx, dest, 165, t, 0.1, 0.09, "triangle");
  tone(ctx, dest, 123, t + 0.07, 0.14, 0.07, "sine");
}

export function playSpecialSix(ctx: AudioContext, dest: AudioNode, delay = 0): void {
  const t = ctx.currentTime + delay;
  tone(ctx, dest, 523.25, t, 0.1, 0.07, "sine");
  tone(ctx, dest, 659.25, t + 0.08, 0.12, 0.06, "sine");
}

/** A short descending musical sting when a completed six-streak is cancelled. */
export function playSixCancelled(ctx: AudioContext, dest: AudioNode, delay = 0): void {
  const t = ctx.currentTime + delay;
  tone(ctx, dest, 523.25, t, 0.16, 0.075, "triangle");
  tone(ctx, dest, 392, t + 0.11, 0.18, 0.075, "triangle");
  tone(ctx, dest, 261.63, t + 0.23, 0.25, 0.085, "sine");
  noiseBurst(ctx, dest, t + 0.22, 0.08, 0.08, 520, "lowpass");
}

export function playVictory(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const notes = [392, 494, 587, 784];
  notes.forEach((freq, index) => {
    tone(ctx, dest, freq, t + index * 0.11, 0.2, 0.09);
  });
}

export function playCompletion(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const notes = [261.63, 329.63, 392, 523.25, 392, 659.25, 784];
  notes.forEach((freq, index) => {
    tone(ctx, dest, freq, t + index * 0.15, 0.26, 0.085);
  });
}

const BED_NOTES = [261.63, 293.66, 329.63, 392, 440, 392, 329.63, 293.66];

export function startBackgroundLoop(ctx: AudioContext, dest: AudioNode): { stop: () => void } {
  let stopped = false;
  let timer: number | null = null;
  const beat = 0.55;

  const schedule = () => {
    if (stopped) {
      return;
    }
    const origin = ctx.currentTime + 0.05;
    BED_NOTES.forEach((freq, index) => {
      tone(ctx, dest, freq, origin + index * beat, beat * 0.9, 0.04, "sine");
      tone(ctx, dest, freq / 2, origin + index * beat, beat * 0.9, 0.018, "triangle");
    });
    timer = window.setTimeout(schedule, BED_NOTES.length * beat * 1000);
  };
  schedule();
  return {
    stop() {
      stopped = true;
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    },
  };
}
