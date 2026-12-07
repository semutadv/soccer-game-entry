// Golden Boot Club — deterministic screenshot scenes.
// A screenshot URL carries ?shot=<name>&seed=<n>. Each scene sets the match
// up exactly (players, ball, clock, score) and then lets the live simulation
// run, so every shot is a real render of the real game, not a mock-up.
//   start — kick-off, both teams in formation, scoreboard 00:00.
//   play  — mid-match attack: the ball at the feet of a home striker near
//           the away box, defenders closing in, clock at 34:12, 1–0.
//   duel  — a loose ball in midfield with both teams converging on it.
//   end   — the full-time screen after a 2–1 home win.

import { PHASE, pitchBounds } from './world.js';
import { PITCH } from './config.js';

function place(state, teamKey, index, x, y) {
  const p = state.players.find((q) => q.team === teamKey && q.index === index);
  if (!p) return;
  p.x = x;
  p.y = y;
  p.homeX = x;
  p.homeY = y;
  p.vx = 0;
  p.vy = 0;
}

export function applyShot(state, shot) {
  const r = pitchBounds();
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const top = r.y;
  const bot = r.y + r.h;

  if (shot === 'play') {
    state.phase = PHASE.PLAY;
    state.clock = 34.2;
    state.score.home = 1;
    state.score.away = 0;
    // Home striker with the ball on the edge of the away box — far enough
    // out that the AI dribbles toward goal instead of shooting at once,
    // so the shot catches the attack building, not the celebration.
    place(state, 'home', 4, r.x + r.w * 0.7, cy - 46);
    place(state, 'home', 3, r.x + r.w * 0.66, cy + 70);
    place(state, 'home', 1, r.x + r.w * 0.55, top + 70);
    place(state, 'home', 2, r.x + r.w * 0.55, bot - 70);
    place(state, 'home', 0, r.x + r.w * 0.16, cy);
    // Away keeper set, defenders closing on the carrier.
    place(state, 'away', 0, r.x + r.w - 14, cy);
    place(state, 'away', 1, r.x + r.w * 0.83, cy - 90);
    place(state, 'away', 2, r.x + r.w * 0.83, cy + 90);
    place(state, 'away', 3, r.x + r.w * 0.7, cy - 120);
    place(state, 'away', 4, r.x + r.w * 0.68, cy + 110);
    const striker = state.players.find((q) => q.team === 'home' && q.index === 4);
    state.carrier = striker;
    state.ball.x = striker.x + 26;
    state.ball.y = striker.y;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.excitement = 0.85;
    return;
  }

  if (shot === 'duel') {
    state.phase = PHASE.PLAY;
    state.clock = 57.6;
    state.score.home = 1;
    state.score.away = 1;
    state.ball.x = cx + 40;
    state.ball.y = cy - 30;
    state.ball.vx = 60;
    state.ball.vy = -40;
    state.carrier = null;
    place(state, 'home', 3, cx - 90, cy - 90);
    place(state, 'home', 4, cx - 40, cy + 80);
    place(state, 'home', 1, cx - 190, top + 90);
    place(state, 'home', 2, cx - 190, bot - 90);
    place(state, 'home', 0, r.x + 60, cy);
    place(state, 'away', 3, cx + 130, cy - 60);
    place(state, 'away', 4, cx + 90, cy + 110);
    place(state, 'away', 1, cx + 220, top + 90);
    place(state, 'away', 2, cx + 220, bot - 90);
    place(state, 'away', 0, r.x + r.w - 60, cy);
    state.excitement = 0.6;
    return;
  }

  if (shot === 'end') {
    state.phase = PHASE.FULLTIME;
    state.clock = 90;
    state.score.home = 2;
    state.score.away = 1;
    state.stats.homeShots = 11;
    state.stats.awayShots = 8;
    state.stats.homePasses = 46;
    state.stats.awayPasses = 39;
    state.events.push({ minute: 90, text: 'FULL TIME — Golden Boot 2–1 Azure Rovers' });
    state.ball.x = cx;
    state.ball.y = cy;
    return;
  }

  // Default: 'start' — plain kick-off.
  state.phase = PHASE.KICKOFF;
  state.phaseTimer = 1.6;
  state.clock = 0;
  state.score.home = 0;
  state.score.away = 0;
}
