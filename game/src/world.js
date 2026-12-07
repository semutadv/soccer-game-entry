// Golden Boot Club — the match simulation: players, ball, AI, goals, clock.
// No rendering lives here; render.js draws whatever this module reports.
// The simulation runs in fixed logical units (the PITCH constants) and a
// variable dt clamped to 1/30s, so a slow frame never teleports the ball.

import { PITCH, MATCH, BALL, PLAYER, TEAMS, FORMATION } from './config.js';
import { makeRng, range } from './random.js';

export const PHASE = {
  KICKOFF: 'kickoff', // Countdown dots before play starts.
  PLAY: 'play',
  GOAL: 'goal', // GOAL! banner, then kick-off again.
  FULLTIME: 'fulltime',
};

function pitchRect() {
  return {
    x: PITCH.marginX,
    y: PITCH.marginTop,
    w: PITCH.width - PITCH.marginX * 2,
    h: PITCH.height - PITCH.marginTop - PITCH.marginBottom,
  };
}

function goalCenterY() {
  const r = pitchRect();
  return r.y + r.h / 2;
}

// The mouth of each goal: home defends the left goal, away the right.
export function goalMouth(side) {
  const r = pitchRect();
  const cy = goalCenterY();
  const half = PITCH.goalWidth / 2;
  if (side === 'home') return { x: r.x, y: cy - half, w: PITCH.goalDepth, h: PITCH.goalWidth };
  return { x: r.x + r.w - PITCH.goalDepth, y: cy - half, w: PITCH.goalDepth, h: PITCH.goalWidth };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Build one player from a formation slot, mirrored for the away side.
function makePlayer(teamKey, slot, index, rng) {
  const team = TEAMS[teamKey];
  const r = pitchRect();
  const fx = team.attacksRight ? slot.x : 1 - slot.x;
  const fy = slot.y;
  return {
    team: teamKey,
    index,
    role: slot.role,
    x: r.x + fx * r.w + range(rng, -6, 6),
    y: r.y + fy * r.h + range(rng, -6, 6),
    vx: 0,
    vy: 0,
    // Facing angle, for the little boot that shows the running direction.
    face: team.attacksRight ? 0 : Math.PI,
    homeX: r.x + fx * r.w,
    homeY: r.y + fy * r.h,
    skin: team.skinTones[index % team.skinTones.length],
    // Number on the shirt, 1-5 for the keeper out to the strikers.
    number: index + 1,
    shootTimer: 0,
    passTimer: 0,
    // A tiny wobble so the team never looks like a marching band.
    wobble: range(rng, 0, Math.PI * 2),
    speed: slot.role === 'keeper' ? PLAYER.keeperSpeed : PLAYER.runSpeed,
  };
}

export function createMatch(seed = 1, opts = {}) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    phase: PHASE.KICKOFF,
    phaseTimer: 2.4,
    // Match clock in seconds of real play; displayed as minutes.
    clock: 0,
    score: { home: 0, away: 0 },
    // Who kicks off next: the team that just conceded.
    kickoffTeam: 'home',
    lastGoalTeam: null,
    lastScorer: null,
    goalFlash: 0,
    players: [],
    ball: { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, spin: 0 },
    // Which player (if any) currently dribbles the ball.
    carrier: null,
    // The human's team. The human always controls the nearest home player
    // to the ball; the away side is fully AI.
    humanTeam: 'home',
    controlled: null,
    // Demo mode: both sides AI, for the attract screen and screenshots.
    demo: !!opts.demo,
    // Event log the HUD and the full-time screen read from.
    events: [],
    // Crowd excitement 0..1, rises after goals and big shots.
    excitement: 0.35,
    stats: { homeShots: 0, awayShots: 0, homePasses: 0, awayPasses: 0 },
  };
  for (let i = 0; i < FORMATION.length; i++) {
    state.players.push(makePlayer('home', FORMATION[i], i, rng));
    state.players.push(makePlayer('away', FORMATION[i], i, rng));
  }
  placeKickoff(state);
  return state;
}

function placeKickoff(state) {
  const r = pitchRect();
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  for (const p of state.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.face = p.team === 'home' ? 0 : Math.PI;
    // The kick-off team's striker stands on the ball; the other side waits
    // outside the centre circle.
    if (p.role === 'attacker' && p.team === state.kickoffTeam) {
      p.x = cx - (p.team === 'home' ? 22 : -22);
      p.y = cy + (p.index === 3 ? -14 : 14);
    }
  }
  state.ball.x = cx;
  state.ball.y = cy;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.carrier = null;
  state.controlled = null;
}

// Which team is defending the goal at x (left = home's goal).
function defendingTeamAt(x) {
  const r = pitchRect();
  return x < r.x + r.w / 2 ? 'home' : 'away';
}

export function goalTarget(teamKey) {
  const r = pitchRect();
  const cy = goalCenterY();
  if (TEAMS[teamKey].attacksRight) return { x: r.x + r.w, y: cy };
  return { x: r.x, y: cy };
}

function nearestPlayer(state, x, y, teamKey) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (teamKey && p.team !== teamKey) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// The human controls the home player nearest the ball (switches on passes).
function updateControlled(state) {
  if (state.demo) {
    state.controlled = null;
    return;
  }
  state.controlled = nearestPlayer(state, state.ball.x, state.ball.y, state.humanTeam);
}

// Move a player toward a point at its top speed, with acceleration.
function steer(state, p, tx, ty, dt, speedScale = 1) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const want = p.speed * speedScale;
  p.vx += (dx / d) * PLAYER.accel * dt;
  p.vy += (dy / d) * PLAYER.accel * dt;
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > want) {
    p.vx = (p.vx / sp) * want;
    p.vy = (p.vy / sp) * want;
  }
  p.face = Math.atan2(p.vy, p.vx);
}

function clampToPitch(p) {
  const r = pitchRect();
  const m = PLAYER.radius;
  p.x = clamp(p.x, r.x - PITCH.goalDepth + m * 0.4, r.x + r.w + PITCH.goalDepth - m * 0.4);
  p.y = clamp(p.y, r.y + m, r.y + r.h - m);
}

// Simple AI: chase the ball when close, hold shape otherwise; keepers hug
// their line and shuffle toward the ball's height.
function runAi(state, p, dt) {
  const ball = state.ball;
  const team = TEAMS[p.team];
  const myGoal = p.team === 'home' ? goalMouth('home') : goalMouth('away');
  const attackGoal = goalTarget(p.team);
  const hasBall = state.carrier === p;
  const ballNear = dist(p.x, p.y, ball.x, ball.y) < 190;

  if (hasBall) {
    // Dribble toward the enemy goal, veering away from the nearest defender.
    let tx = attackGoal.x;
    let ty = attackGoal.y + Math.sin(state.clock * 1.3 + p.wobble) * 40;
    const foe = nearestPlayer(state, p.x, p.y, p.team === 'home' ? 'away' : 'home');
    if (foe && dist(p.x, p.y, foe.x, foe.y) < 70) {
      ty += p.y < ball.y ? -60 : 60;
      tx = p.x + (team.attacksRight ? 120 : -120);
    }
    steer(state, p, tx, ty, dt, 0.92);
    // Attackers shoot when close enough; defenders and keepers pass instead.
    const dGoal = dist(p.x, p.y, attackGoal.x, attackGoal.y);
    if (p.role === 'attacker' && dGoal < 260 && p.shootTimer <= 0) shoot(state, p);
    else if (p.role !== 'attacker' && dGoal < 300 && p.passTimer <= 0) passBall(state, p);
    return;
  }

  if (p.role === 'keeper') {
    const gx = myGoal.x + (p.team === 'home' ? -8 : PITCH.goalDepth + 8);
    const gy = clamp(ball.y, myGoal.y + 14, myGoal.y + myGoal.h - 14);
    // Rush out when the ball is loose and close to the goal.
    if (!state.carrier && dist(ball.x, ball.y, gx, gy) < 130) steer(state, p, ball.x, ball.y, dt);
    else steer(state, p, gx, gy, dt, 0.8);
    return;
  }

  // Off the ball: the closest two outfielders press, the rest hold shape.
  const mates = state.players.filter((q) => q.team === p.team && q.role !== 'keeper');
  const sorted = [...mates].sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  const pressing = sorted[0] === p || sorted[1] === p;
  if (state.carrier && state.carrier.team !== p.team && pressing) {
    steer(state, p, state.carrier.x, state.carrier.y, dt);
  } else if (!state.carrier && ballNear && pressing) {
    steer(state, p, ball.x, ball.y, dt);
  } else {
    // Hold formation, shifted toward the ball like a real back line.
    const shiftX = (ball.x - (pitchRect().x + pitchRect().w / 2)) * 0.18;
    const shiftY = (ball.y - goalCenterY()) * 0.22;
    steer(state, p, p.homeX + shiftX, p.homeY + shiftY, dt, 0.55);
  }
}

// A pass: the ball rolls to the best-placed teammate ahead of the carrier.
export function passBall(state, p) {
  if (state.carrier !== p) return false;
  const mates = state.players.filter((q) => q.team === p.team && q !== p);
  const attackGoal = goalTarget(p.team);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const forward = p.team === 'home' ? m.x - p.x : p.x - m.x;
    const d = dist(p.x, p.y, m.x, m.y);
    if (d < 30 || d > 420) continue;
    // Prefer teammates further up the pitch and in space.
    const foe = nearestPlayer(state, m.x, m.y, p.team === 'home' ? 'away' : 'home');
    const space = foe ? dist(m.x, m.y, foe.x, foe.y) : 200;
    const score = forward * 0.8 + space * 1.4 - d * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (!best) return false;
  const dx = best.x - p.x;
  const dy = best.y - p.y;
  const d = Math.hypot(dx, dy);
  const power = Math.min(BALL.passPower, 240 + d * 0.9);
  state.ball.vx = (dx / d) * power;
  state.ball.vy = (dy / d) * power;
  state.ball.z = 0;
  state.carrier = null;
  p.passTimer = PLAYER.passCooldown;
  if (p.team === 'home') state.stats.homePasses++;
  else state.stats.awayPasses++;
  return true;
}

// A shot: the ball flies at the goal with a little lift and inaccuracy.
export function shoot(state, p) {
  if (state.carrier !== p) return false;
  const target = goalTarget(p.team);
  const aimY = target.y + range(state.rng, -PITCH.goalWidth / 2 + 12, PITCH.goalWidth / 2 - 12);
  const dx = target.x - p.x;
  const dy = aimY - p.y;
  const d = Math.hypot(dx, dy);
  state.ball.vx = (dx / d) * BALL.shotPower;
  state.ball.vy = (dy / d) * BALL.shotPower;
  state.ball.vz = range(state.rng, 90, 190);
  state.ball.z = 2;
  state.carrier = null;
  p.shootTimer = PLAYER.shootCooldown;
  state.excitement = Math.min(1, state.excitement + 0.35);
  if (p.team === 'home') state.stats.homeShots++;
  else state.stats.awayShots++;
  return true;
}

function onGoal(state, teamKey) {
  state.score[teamKey]++;
  state.lastGoalTeam = teamKey;
  const scorer = state.players.find((p) => p.team === teamKey && p.role === 'attacker');
  state.lastScorer = scorer ? scorer.number : null;
  state.phase = PHASE.GOAL;
  state.phaseTimer = MATCH.goalCelebrationSeconds;
  state.goalFlash = 1;
  state.excitement = 1;
  state.kickoffTeam = teamKey === 'home' ? 'away' : 'home';
  state.carrier = null;
  state.events.push({
    minute: matchMinute(state),
    text: `GOAL — ${TEAMS[teamKey].name} ${state.score.home}–${state.score.away}`,
  });
}

// The displayed minute: 90 real seconds map onto a 90-minute match.
export function matchMinute(state) {
  return Math.min(90, Math.floor((state.clock / MATCH.durationSeconds) * 90) + 1);
}

export function matchClockText(state) {
  const minute = Math.floor((state.clock / MATCH.durationSeconds) * 90);
  const second = Math.floor(((state.clock / MATCH.durationSeconds) * 90 - minute) * 60);
  return `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
}

function ballOutOfPlay(state) {
  const r = pitchRect();
  const b = state.ball;
  // Goals: the ball crossed the line inside the mouth.
  const cy = goalCenterY();
  const half = PITCH.goalWidth / 2;
  if (b.x < r.x - 2 && Math.abs(b.y - cy) < half - 4) {
    onGoal(state, 'away');
    return true;
  }
  if (b.x > r.x + r.w + 2 && Math.abs(b.y - cy) < half - 4) {
    onGoal(state, 'home');
    return true;
  }
  // Posts and walls: bounce the ball back into play.
  if (b.x < r.x - PITCH.goalDepth && Math.abs(b.y - cy) >= half) {
    b.x = r.x - PITCH.goalDepth;
    b.vx = Math.abs(b.vx) * 0.6;
  }
  if (b.x > r.x + r.w + PITCH.goalDepth && Math.abs(b.y - cy) >= half) {
    b.x = r.x + r.w + PITCH.goalDepth;
    b.vx = -Math.abs(b.vx) * 0.6;
  }
  if (b.y < r.y + BALL.radius) {
    b.y = r.y + BALL.radius;
    b.vy = Math.abs(b.vy) * 0.55;
  }
  if (b.y > r.y + r.h - BALL.radius) {
    b.y = r.y + r.h - BALL.radius;
    b.vy = -Math.abs(b.vy) * 0.55;
  }
  return false;
}

// Steal: a defender close to the carrier wins the ball.
function tackles(state) {
  if (!state.carrier) return;
  const carrier = state.carrier;
  const foeTeam = carrier.team === 'home' ? 'away' : 'home';
  for (const p of state.players) {
    if (p.team !== foeTeam) continue;
    if (dist(p.x, p.y, carrier.x, carrier.y) < PLAYER.tackleRadius) {
      state.carrier = p;
      state.ball.vx = p.vx * 0.4;
      state.ball.vy = p.vy * 0.4;
      return;
    }
  }
}

// Loose-ball pickup: the nearest player within control radius takes it.
function pickups(state) {
  if (state.carrier) return;
  const speed = Math.hypot(state.ball.vx, state.ball.vy);
  if (speed > 420) return; // Too hot to trap.
  const near = nearestPlayer(state, state.ball.x, state.ball.y, null);
  if (near && dist(near.x, near.y, state.ball.x, state.ball.y) < PLAYER.controlRadius) {
    state.carrier = near;
    state.ball.vx = 0;
    state.ball.vy = 0;
  }
}

function stepBall(state, dt) {
  const b = state.ball;
  if (state.carrier) {
    // Glue the ball just ahead of the carrier, in the direction faced.
    const c = state.carrier;
    b.x = c.x + Math.cos(c.face) * BALL.dribbleDistance;
    b.y = c.y + Math.sin(c.face) * BALL.dribbleDistance;
    b.vx = 0;
    b.vy = 0;
    b.z = 0;
    return;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const drag = Math.max(0, 1 - BALL.friction * dt);
  b.vx *= drag;
  b.vy *= drag;
  if (Math.hypot(b.vx, b.vy) < 8) {
    b.vx = 0;
    b.vy = 0;
  }
  // A little hop: z rises and falls under gravity, purely visual.
  if (b.z > 0 || b.vz > 0) {
    b.vz -= 520 * dt;
    b.z += b.vz * dt;
    if (b.z < 0) {
      b.z = 0;
      b.vz = 0;
    }
  }
  b.spin += dt * 6;
}

export function update(state, dt, input) {
  dt = Math.min(dt, 1 / 30);
  state.goalFlash = Math.max(0, state.goalFlash - dt * 0.7);
  state.excitement = Math.max(0.3, state.excitement - dt * 0.05);

  if (state.phase === PHASE.KICKOFF) {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      state.phase = PHASE.PLAY;
    }
    return;
  }

  if (state.phase === PHASE.GOAL) {
    state.phaseTimer -= dt;
    stepBall(state, dt);
    if (state.phaseTimer <= 0) {
      placeKickoff(state);
      state.phase = PHASE.KICKOFF;
      state.phaseTimer = 1.8;
    }
    return;
  }

  if (state.phase === PHASE.FULLTIME) {
    state.phaseTimer += dt;
    return;
  }

  // PLAY
  state.clock += dt;
  if (state.clock >= MATCH.durationSeconds) {
    state.clock = MATCH.durationSeconds;
    state.phase = PHASE.FULLTIME;
    state.phaseTimer = MATCH.fullTimeHoldSeconds;
    state.carrier = null;
    state.events.push({ minute: 90, text: `FULL TIME — ${TEAMS.home.name} ${state.score.home}–${state.score.away} ${TEAMS.away.name}` });
    return;
  }

  for (const p of state.players) {
    p.shootTimer = Math.max(0, p.shootTimer - dt);
    p.passTimer = Math.max(0, p.passTimer - dt);
  }

  // Human input drives the controlled player; everyone else runs AI.
  const ctrl = state.controlled;
  for (const p of state.players) {
    if (p === ctrl && !state.demo) continue;
    runAi(state, p, dt);
  }
  if (ctrl && !state.demo && input) {
    const ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      const tx = ctrl.x + (ix / len) * 120;
      const ty = ctrl.y + (iy / len) * 120;
      steer(state, ctrl, tx, ty, dt, 1);
    } else {
      ctrl.vx *= 0.82;
      ctrl.vy *= 0.82;
      if (Math.hypot(ctrl.vx, ctrl.vy) < 6) {
        ctrl.vx = 0;
        ctrl.vy = 0;
      }
    }
    if (input.shootPressed) {
      if (state.carrier === ctrl) shoot(state, ctrl);
    }
    if (input.passPressed) {
      if (state.carrier === ctrl) passBall(state, ctrl);
    }
    // Mouse aim: click shoots toward the click point, right-click passes.
    if (input.mouseShoot) {
      if (state.carrier === ctrl) {
        const dx = input.mouseShoot.x - ctrl.x;
        const dy = input.mouseShoot.y - ctrl.y;
        const d = Math.hypot(dx, dy) || 1;
        state.ball.vx = (dx / d) * BALL.shotPower;
        state.ball.vy = (dy / d) * BALL.shotPower;
        state.ball.vz = range(state.rng, 60, 140);
        state.ball.z = 2;
        state.carrier = null;
        ctrl.shootTimer = PLAYER.shootCooldown;
        state.stats.homeShots++;
        state.excitement = Math.min(1, state.excitement + 0.3);
      }
      input.mouseShoot = null;
    }
    if (input.mousePass) {
      if (state.carrier === ctrl) passBall(state, ctrl);
      input.mousePass = null;
    }
  }

  for (const p of state.players) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    clampToPitch(p);
    // A gentle separation so players never stack on one spot.
    for (const q of state.players) {
      if (q === p) continue;
      const dx = p.x - q.x;
      const dy = p.y - q.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < PLAYER.radius * 1.7) {
        const push = (PLAYER.radius * 1.7 - d) / 2;
        p.x += (dx / d) * push;
        p.y += (dy / d) * push;
      }
    }
  }

  stepBall(state, dt);
  tackles(state);
  pickups(state);
  if (ballOutOfPlay(state)) return;
  updateControlled(state);
}

// Restart the whole match (the Play Again button calls this).
export function resetMatch(state) {
  state.clock = 0;
  state.score.home = 0;
  state.score.away = 0;
  state.events = [];
  state.kickoffTeam = 'home';
  state.lastGoalTeam = null;
  state.phase = PHASE.KICKOFF;
  state.phaseTimer = 2.4;
  state.excitement = 0.35;
  state.stats = { homeShots: 0, awayShots: 0, homePasses: 0, awayPasses: 0 };
  placeKickoff(state);
}

export function pitchBounds() {
  return pitchRect();
}
