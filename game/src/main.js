// Golden Boot Club — entry point: canvas setup, game loop, shot harness.
// The game is a single HTML5 canvas scaled to the window with a fixed
// logical resolution (1280x720), so the layout is identical on every screen.
// Query params: ?shot=start|play|duel|end&seed=N stages a deterministic
// screenshot scene; ?demo=1 lets both sides play themselves (attract mode).

import { PITCH, MATCH } from './config.js';
import { createMatch, update, resetMatch, PHASE, matchClockText } from './world.js';
import { render, playAgainRect } from './render.js';
import { createInput, attachInput, clearEdges } from './input.js';
import { applyShot } from './shots.js';
import { hashSeed } from './random.js';
import { whistle, goalCheer, kickThump, click, countdownBeep, setMuted } from './audio.js';

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const seed = seedParam === null ? (Date.now() % 2147483647) : hashSeed(seedParam);
const shot = params.get('shot');
const demo = params.get('demo') === '1' || shot !== null;
// ?turbo=N shortens the match to N real seconds: handy for playtesting
// the full-time screen without waiting out the whole 90 seconds.
const turbo = Number(params.get('turbo'));
if (Number.isFinite(turbo) && turbo > 0) MATCH.durationSeconds = turbo;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = PITCH.width;
canvas.height = PITCH.height;

const state = createMatch(seed, { demo });
if (shot) applyShot(state, shot);

// Screenshot mode freezes the match after a short fixed pre-simulation, so
// a ?shot= URL always renders the same scene however long the page took to
// load. The first key press or click unfreezes it and the match plays on.
// Normal play (no ?shot=) is never frozen.
const PRE_SIM_SECONDS = { start: 0, play: 0.2, duel: 0.4, end: 0 };
let frozen = shot !== null;
let interacted = false;
if (frozen) {
  const seconds = PRE_SIM_SECONDS[shot] ?? 0;
  const steps = Math.round(seconds * 60);
  const frozenInput = createInput();
  for (let i = 0; i < steps; i++) update(state, 1 / 60, frozenInput);
}
window.addEventListener('keydown', () => { interacted = true; }, { once: true });
canvas.addEventListener('mousedown', () => { interacted = true; }, { once: true });

const input = createInput();
let scale = 1;
let offsetX = 0;
let offsetY = 0;

function fitCanvas() {
  const availW = window.innerWidth;
  const availH = window.innerHeight;
  scale = Math.min(availW / PITCH.width, availH / PITCH.height);
  const w = Math.floor(PITCH.width * scale);
  const h = Math.floor(PITCH.height * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  offsetX = (availW - w) / 2;
  offsetY = (availH - h) / 2;
}

function toLogical(clientX, clientY) {
  return { x: (clientX - offsetX) / scale, y: (clientY - offsetY) / scale };
}

fitCanvas();
window.addEventListener('resize', fitCanvas);
attachInput(input, canvas, toLogical);

// Clicking the Play Again button (or Enter) restarts the match.
canvas.addEventListener('click', (e) => {
  if (state.phase !== PHASE.FULLTIME) return;
  const rect = canvas.getBoundingClientRect();
  const p = toLogical(e.clientX - rect.left, e.clientY - rect.top);
  const btn = playAgainRect();
  if (p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
    click();
    resetMatch(state);
  }
});

let last = performance.now();
let lastPhase = state.phase;
let lastScoreHome = state.score.home;
let lastScoreAway = state.score.away;
let lastClockSecond = -1;
let rafId = 0;

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;

  // Sound cues on phase and score changes.
  if (state.phase !== lastPhase) {
    if (state.phase === PHASE.PLAY && lastPhase === PHASE.KICKOFF) countdownBeep(true);
    else if (state.phase === PHASE.GOAL) goalCheer();
    else if (state.phase === PHASE.FULLTIME) whistle(true);
    else if (state.phase === PHASE.KICKOFF) whistle(false);
    lastPhase = state.phase;
  }
  if (state.score.home !== lastScoreHome || state.score.away !== lastScoreAway) {
    lastScoreHome = state.score.home;
    lastScoreAway = state.score.away;
  }
  const clockSecond = Math.floor(state.clock);
  if (clockSecond !== lastClockSecond) {
    lastClockSecond = clockSecond;
    if (state.phase === PHASE.KICKOFF && state.phaseTimer < 1.1) countdownBeep(false);
  }

  setMuted(input.muted);
  const hadCarrier = state.carrier;
  if (frozen && !interacted) {
    // Frozen screenshot scene: render only, the match does not advance.
  } else {
    frozen = false;
    update(state, dt, input);
  }
  if (state.carrier && !hadCarrier) kickThump(false);
  if (input.restartPressed && state.phase === PHASE.FULLTIME) {
    click();
    resetMatch(state);
  }
  // Any key in demo mode hands control to the human.
  if (state.demo && (input.shootPressed || input.passPressed || input.up || input.down || input.left || input.right)) {
    state.demo = false;
  }
  clearEdges(input);

  render(ctx, state, now / 1000);

  // Expose a tiny debug handle for playtesting and screenshots.
  window.__goldenBoot = {
    state,
    clock: matchClockText(state),
    phase: state.phase,
    score: { ...state.score },
  };

  rafId = requestAnimationFrame(frame);
}

rafId = requestAnimationFrame(frame);

// Keep the loop alive across tab switches: rAF pauses, the dt clamp keeps
// the simulation honest when the tab comes back.
document.addEventListener('visibilitychange', () => {
  last = performance.now();
});
