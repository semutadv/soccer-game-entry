// Golden Boot Club — tiny WebAudio sound effects, no audio files.
// Everything is synthesized: a two-tone referee whistle, a rising goal
// cheer (a quick major arpeggio), a soft kick thump and a click for the UI.
// The context is created lazily on the first user gesture so browsers never
// block the page; in headless runs without audio it simply stays silent.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = !!value;
}

export function isMuted() {
  return muted;
}

// Create (or reuse) the audio context. Returns null when audio is unavailable.
function audio() {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch (_err) {
    return null;
  }
}

// One oscillator note with a quick attack and an exponential decay.
function tone(ac, { freq, freqEnd, type, start, dur, gain }) {
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  if (freqEnd !== undefined) osc.frequency.exponentialRampToValueAtTime(freqEnd, ac.currentTime + start + dur);
  amp.gain.setValueAtTime(0.0001, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(gain, ac.currentTime + start + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.05);
}

// The referee's whistle: two short blasts, the second a touch higher.
export function whistle(long = false) {
  const ac = audio();
  if (!ac) return;
  tone(ac, { freq: 2350, freqEnd: 2150, type: 'square', start: 0, dur: long ? 0.55 : 0.16, gain: 0.08 });
  tone(ac, { freq: 2350, freqEnd: 2150, type: 'square', start: long ? 0.65 : 0.22, dur: long ? 0.55 : 0.16, gain: 0.08 });
  tone(ac, { freq: 2350, freqEnd: 2150, type: 'square', start: long ? 1.3 : 0.44, dur: long ? 0.7 : 0.14, gain: 0.08 });
}

// A goal cheer: a bright rising arpeggio, C-E-G-C, over half a second.
export function goalCheer() {
  const ac = audio();
  if (!ac) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    tone(ac, { freq, type: 'triangle', start: i * 0.09, dur: 0.34, gain: 0.12 });
    tone(ac, { freq: freq * 2, type: 'sine', start: i * 0.09, dur: 0.2, gain: 0.04 });
  });
}

// A soft thump when a foot meets the ball.
export function kickThump(hard = false) {
  const ac = audio();
  if (!ac) return;
  tone(ac, { freq: hard ? 170 : 120, freqEnd: 55, type: 'sine', start: 0, dur: 0.12, gain: hard ? 0.22 : 0.13 });
}

// A short UI click for buttons and the kick-off countdown beep.
export function click() {
  const ac = audio();
  if (!ac) return;
  tone(ac, { freq: 880, type: 'sine', start: 0, dur: 0.07, gain: 0.08 });
}

export function countdownBeep(final = false) {
  const ac = audio();
  if (!ac) return;
  tone(ac, { freq: final ? 1320 : 880, type: 'sine', start: 0, dur: final ? 0.22 : 0.1, gain: 0.09 });
}
