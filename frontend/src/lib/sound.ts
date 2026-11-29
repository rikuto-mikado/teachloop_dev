/**
 * Sound effects, synthesized with Web Audio (no audio files: original, tiny, instant).
 *
 * Soft bell timbre (sine + a quiet octave partial + a hint of triangle), short
 * envelopes and a gentle echo on the "celebration" cues. Quiet by design: a classroom
 * of 50 phones must never become noisy.
 *
 * Browsers only allow audio after a user gesture, so the context is created/resumed on
 * the first tap (`installSoundUnlock`). Cues triggered later by the server (e.g. groups
 * announced) then play normally.
 */

export type Cue =
  'tap' | 'select' | 'question' | 'match' | 'done' | 'timeUp' | 'message' | 'finish' | 'call';

type Note = { f: number; at: number; dur: number; gain?: number };

/** Each cue as notes: frequency (Hz), start (s), length (s). */
const CUES: Record<Cue, { notes: Note[]; echo?: boolean; kind?: 'tick' | 'bell' | 'pop' }> = {
  // A tiny wooden tick for presses.
  tap: { kind: 'tick', notes: [{ f: 1400, at: 0, dur: 0.05, gain: 0.5 }] },
  // Answer sent: a rising pair (G5 → C6).
  select: {
    notes: [
      { f: 784, at: 0, dur: 0.22 },
      { f: 1047, at: 0.075, dur: 0.32 },
    ],
  },
  // A new question: a calm, inviting fourth (E5 → A5).
  question: {
    notes: [
      { f: 659, at: 0, dur: 0.3 },
      { f: 880, at: 0.12, dur: 0.5 },
    ],
  },
  // Groups announced: a bright arpeggio with a sparkle (C5 E5 G5 C6 E6).
  match: {
    echo: true,
    notes: [
      { f: 523, at: 0, dur: 0.5 },
      { f: 659, at: 0.08, dur: 0.5 },
      { f: 784, at: 0.16, dur: 0.55 },
      { f: 1047, at: 0.24, dur: 0.8 },
      { f: 1319, at: 0.32, dur: 0.9, gain: 0.55 },
    ],
  },
  // Teaching done: a happy "ta-da" (G5 → C6 + E6).
  done: {
    echo: true,
    notes: [
      { f: 784, at: 0, dur: 0.18 },
      { f: 1047, at: 0.11, dur: 0.6 },
      { f: 1319, at: 0.11, dur: 0.6, gain: 0.5 },
    ],
  },
  // Time is up: three soft rings of a small bell (A5).
  timeUp: {
    notes: [
      { f: 880, at: 0, dur: 0.45 },
      { f: 880, at: 0.42, dur: 0.45 },
      { f: 1175, at: 0.84, dur: 0.9 },
    ],
  },
  // A group called the teacher (先生をよぶ, teacher's screen only): a soft two-tone
  // door chime (B5 → G5), unlike every student-side cue so it stands out in a busy room.
  call: {
    echo: true,
    notes: [
      { f: 988, at: 0, dur: 0.55 },
      { f: 784, at: 0.3, dur: 0.9 },
    ],
  },
  // A chat message arrived: a quiet bubble pop.
  message: { kind: 'pop', notes: [{ f: 620, at: 0, dur: 0.09, gain: 0.6 }] },
  // Class finished: a little fanfare resolving to a chord.
  finish: {
    echo: true,
    notes: [
      { f: 523, at: 0, dur: 0.2 },
      { f: 659, at: 0.12, dur: 0.2 },
      { f: 784, at: 0.24, dur: 0.25 },
      { f: 1047, at: 0.4, dur: 1.1 },
      { f: 1319, at: 0.4, dur: 1.1, gain: 0.45 },
      { f: 1568, at: 0.4, dur: 1.1, gain: 0.3 },
    ],
  },
};

const MASTER_GAIN = 0.2;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private echoIn: GainNode | null = null;
  private enabled = true;

  setEnabled(on: boolean): void {
    this.enabled = on;
  }

  /** Create/resume the context. Must run inside a user gesture the first time. */
  unlock(): void {
    try {
      if (!this.ctx) {
        // Older iOS Safari only has the prefixed constructor.
        const w = window as unknown as {
          AudioContext?: typeof AudioContext;
          webkitAudioContext?: typeof AudioContext;
        };
        const Ctor = w.AudioContext ?? w.webkitAudioContext;
        if (!Ctor) return;
        const ctx = new Ctor();
        const master = ctx.createGain();
        master.gain.value = MASTER_GAIN;
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.ratio.value = 8;
        master.connect(limiter).connect(ctx.destination);
        // A short feedback echo for celebration cues.
        const echoIn = ctx.createGain();
        echoIn.gain.value = 0.22;
        const delay = ctx.createDelay(1);
        delay.delayTime.value = 0.13;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.32;
        echoIn.connect(delay).connect(feedback).connect(delay);
        delay.connect(master);
        this.ctx = ctx;
        this.master = master;
        this.echoIn = echoIn;
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      /* audio unavailable — stay silent */
    }
  }

  play(cue: Cue): void {
    if (!this.enabled || !this.ctx || !this.master || document.hidden) return;
    if (this.ctx.state !== 'running') return;
    const spec = CUES[cue];
    const now = this.ctx.currentTime + 0.01;
    for (const note of spec.notes) this.voice(spec.kind ?? 'bell', note, now, spec.echo ?? false);
  }

  private voice(kind: 'tick' | 'bell' | 'pop', note: Note, t0: number, echo: boolean): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const start = t0 + note.at;
    const end = start + note.dur;
    const out = ctx.createGain();
    const peak = (note.gain ?? 1) * (kind === 'tick' ? 0.35 : 0.55);
    out.gain.setValueAtTime(0.0001, start);
    out.gain.exponentialRampToValueAtTime(peak, start + (kind === 'bell' ? 0.008 : 0.003));
    out.gain.exponentialRampToValueAtTime(0.0001, end);
    out.connect(master);
    if (echo && this.echoIn) out.connect(this.echoIn);

    const partials: [OscillatorType, number, number][] =
      kind === 'bell'
        ? [
            ['sine', 1, 1],
            ['sine', 2.01, 0.22],
            ['triangle', 1, 0.12],
          ]
        : [['sine', 1, 1]];
    for (const [type, ratio, level] of partials) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(note.f * ratio, start);
      if (kind === 'tick') osc.frequency.exponentialRampToValueAtTime(note.f * 0.55, end);
      if (kind === 'pop') osc.frequency.exponentialRampToValueAtTime(note.f * 1.7, end);
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(out);
      osc.start(start);
      osc.stop(end + 0.02);
    }
  }
}

export const sound = new SoundEngine();

/** Resume audio on the first gesture (and after the page comes back on iOS). */
export function installSoundUnlock(): void {
  const unlock = () => sound.unlock();
  // Capture phase: runs before any button handler, so even the very first tap can sound.
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true });
}

export const CUE_NAMES = Object.keys(CUES) as Cue[];
