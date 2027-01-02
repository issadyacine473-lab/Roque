import { useSettings } from '@/stores/settings';

type Cue = 'move' | 'capture' | 'castle' | 'check' | 'promote' | 'end' | 'start' | 'low' | 'error' | 'success' | 'notify';
let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;

/** Short struck-wood and felt sounds, synthesised so that nothing has to be downloaded or licensed. */
function strike(ctx: AudioContext, out: AudioNode, at: number, { pitch, decay, body = 0.5, click = 0.5 }: { pitch: number; decay: number; body?: number; click?: number }) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  }
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = pitch * 5.2;
  band.Q.value = 1.1;
  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(click, at);
  clickGain.gain.exponentialRampToValueAtTime(0.0005, at + decay * 0.55);
  source.connect(band).connect(clickGain).connect(out);
  source.start(at);
  for (const [ratio, level] of [[1, 1], [2.76, 0.34], [5.4, 0.1]] as const) {
    const tone = ctx.createOscillator();
    tone.frequency.setValueAtTime(pitch * ratio * 1.04, at);
    tone.frequency.exponentialRampToValueAtTime(pitch * ratio, at + 0.02);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(body * level, at + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + decay / ratio ** 0.5);
    tone.connect(gain).connect(out);
    tone.start(at);
    tone.stop(at + decay + 0.02);
  }
}

function chime(ctx: AudioContext, out: AudioNode, at: number, notes: number[], gap = 0.09, level = 0.16) {
  notes.forEach((frequency, i) => {
    const tone = ctx.createOscillator();
    tone.type = 'triangle';
    tone.frequency.value = frequency;
    const gain = ctx.createGain();
    const start = at + i * gap;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + 0.34);
    tone.connect(gain).connect(out);
    tone.start(start);
    tone.stop(start + 0.36);
  });
}

export function play(cue: Cue): void {
  const { sound, volume, haptics } = useSettings.getState();
  if (haptics && typeof navigator !== 'undefined' && navigator.vibrate && matchMedia('(pointer: coarse)').matches) {
    const pattern = { capture: 14, check: [10, 30, 10], end: [18, 50, 18], error: [8, 24, 8], success: [14, 40, 26], move: 7 }[cue as 'move'];
    if (pattern && navigator.userActivation?.hasBeenActive) navigator.vibrate(pattern);
  }
  if (!sound || volume === 0) return;
  try {
    context ??= new AudioContext({ latencyHint: 'interactive' });
    if (context.state === 'suspended') void context.resume();
    const ctx = context;
    const out = ctx.createGain();
    out.gain.value = volume * 0.7;
    out.connect(ctx.destination);
    const now = ctx.currentTime;
    if (cue === 'move') strike(ctx, out, now, { pitch: 210, decay: 0.09 });
    else if (cue === 'capture') { strike(ctx, out, now, { pitch: 290, decay: 0.07, click: 0.8 }); strike(ctx, out, now + 0.035, { pitch: 180, decay: 0.11, body: 0.6 }); }
    else if (cue === 'castle') { strike(ctx, out, now, { pitch: 210, decay: 0.08 }); strike(ctx, out, now + 0.085, { pitch: 235, decay: 0.09 }); }
    else if (cue === 'check') { strike(ctx, out, now, { pitch: 230, decay: 0.09 }); chime(ctx, out, now + 0.02, [587], 0, 0.1); }
    else if (cue === 'promote') { strike(ctx, out, now, { pitch: 210, decay: 0.09 }); chime(ctx, out, now + 0.05, [523, 784], 0.07, 0.1); }
    else if (cue === 'start') chime(ctx, out, now, [392, 523], 0.1, 0.11);
    else if (cue === 'end') chime(ctx, out, now, [523, 392, 330], 0.12, 0.12);
    else if (cue === 'success') chime(ctx, out, now, [523, 659], 0.08, 0.1);
    else if (cue === 'error') strike(ctx, out, now, { pitch: 120, decay: 0.16, click: 0.15 });
    else if (cue === 'low') chime(ctx, out, now, [880], 0, 0.09);
    else chime(ctx, out, now, [659], 0, 0.1);
    setTimeout(() => out.disconnect(), 1200);
  } catch { /* audio unavailable: the board stays fully usable */ }
}

export function playMove(move: { capture: boolean; castle: boolean; check: boolean; promotion: boolean }): void {
  play(move.check ? 'check' : move.promotion ? 'promote' : move.capture ? 'capture' : move.castle ? 'castle' : 'move');
}
