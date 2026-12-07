// Golden Boot Club — all canvas drawing: pitch, goals, players, ball, HUD.
// The renderer only reads the match state; it never mutates it. Colours are
// bright and high-contrast on purpose: the screenshots are the entry's face.

import { PITCH, TEAMS, AD_BOARDS } from './config.js';
import { PHASE, pitchBounds, matchClockText, matchMinute } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx, time) {
  const r = pitchBounds();
  // Surround: a deep green apron, then the boards, then the grass.
  ctx.fillStyle = '#0b5d2e';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);

  // Advertising boards: a bright ring of invented sponsors. They sit in the
  // strips between the scoreboard (top centre) and the pitch, and between
  // the pitch and the help line at the very bottom.
  const boardH = 22;
  const boardW = 150;
  const gap = 10;
  const total = AD_BOARDS.length * (boardW + gap) - gap;
  let bx = (PITCH.width - total) / 2;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const ad of AD_BOARDS) {
    ctx.fillStyle = ad.bg;
    ctx.fillRect(bx, r.y - boardH - 4, boardW, boardH);
    ctx.fillStyle = ad.fg;
    ctx.fillText(ad.text, bx + boardW / 2, r.y - boardH / 2 - 4);
    bx += boardW + gap;
  }
  // Bottom boards mirror the top row.
  bx = (PITCH.width - total) / 2;
  for (const ad of AD_BOARDS) {
    ctx.fillStyle = ad.bg;
    ctx.fillRect(bx, r.y + r.h + 4, boardW, boardH);
    ctx.fillStyle = ad.fg;
    ctx.fillText(ad.text, bx + boardW / 2, r.y + r.h + boardH / 2 + 4);
    bx += boardW + gap;
  }

  // Grass: alternating mowing stripes, vertical bands.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2fae4e' : '#28a047';
    ctx.fillRect(r.x + (i * r.w) / stripes, r.y, r.w / stripes + 1, r.h);
  }

  // Chalk lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.beginPath();
  ctx.moveTo(r.x + r.w / 2, r.y);
  ctx.lineTo(r.x + r.w / 2, r.y + r.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? r.x : r.x + r.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), r.y + r.h / 2 - 130, 150, 260);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), r.y + r.h / 2 - 82, 62, 164);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, r.y + r.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs: a quarter circle inside each corner of the pitch.
    const corners = [
      { x: r.x, y: r.y, a0: 0, a1: Math.PI / 2 },
      { x: r.x + r.w, y: r.y, a0: Math.PI / 2, a1: Math.PI },
      { x: r.x, y: r.y + r.h, a0: -Math.PI / 2, a1: 0 },
      { x: r.x + r.w, y: r.y + r.h, a0: Math.PI, a1: (Math.PI * 3) / 2 },
    ];
    for (const c of corners) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 14, c.a0, c.a1);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  const r = pitchBounds();
  const cy = r.y + r.h / 2;
  const half = PITCH.goalWidth / 2;
  for (const side of ['left', 'right']) {
    const x0 = side === 'left' ? r.x - PITCH.goalDepth : r.x + r.w;
    // Net: a white mesh drawn as a grid of faint lines, over a dark mouth.
    ctx.fillStyle = '#123524';
    ctx.fillRect(x0, cy - half, PITCH.goalDepth, PITCH.goalWidth);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + (i * PITCH.goalDepth) / 5, cy - half);
      ctx.lineTo(x0 + (i * PITCH.goalDepth) / 5, cy + half);
      ctx.stroke();
    }
    for (let i = 1; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(x0, cy - half + (i * PITCH.goalWidth) / 9);
      ctx.lineTo(x0 + PITCH.goalDepth, cy - half + (i * PITCH.goalWidth) / 9);
      ctx.stroke();
    }
    // Posts and crossbar: thick white frame.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x0, cy - half);
    ctx.lineTo(x0 + (side === 'left' ? PITCH.goalDepth : 0), cy - half);
    ctx.lineTo(x0 + (side === 'left' ? PITCH.goalDepth : 0), cy + half);
    ctx.lineTo(x0, cy + half);
    ctx.stroke();
  }
}

function drawShadow(ctx, x, y, radius, lift) {
  const squash = 0.45;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + radius * 0.75, radius * (1 - lift * 0.004), radius * squash * (1 - lift * 0.004), 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, p, isControlled, time) {
  const team = TEAMS[p.team];
  const bob = Math.sin(time * 10 + p.wobble) * 1.5;
  const moving = Math.hypot(p.vx, p.vy) > 30;
  const lift = moving ? Math.abs(bob) : 0;
  drawShadow(ctx, p.x, p.y, 15, lift);

  // Selection ring under the human-controlled player.
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffc93c';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 34);
    ctx.lineTo(p.x - 7, p.y - 46);
    ctx.lineTo(p.x + 7, p.y - 46);
    ctx.closePath();
    ctx.fill();
  }

  const y = p.y - lift;
  // Legs: two little boots that alternate when running.
  const stride = moving ? Math.sin(time * 14 + p.wobble) * 5 : 0;
  const fx = Math.cos(p.face);
  const fy = Math.sin(p.face);
  const px = -fy;
  const py = fx;
  ctx.fillStyle = '#20242a';
  ctx.beginPath();
  ctx.arc(p.x + px * 6 + fx * stride, y + 10, 4.5, 0, Math.PI * 2);
  ctx.arc(p.x - px * 6 - fx * stride, y + 10, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Body: shirt circle with trim ring and shorts block.
  ctx.fillStyle = team.shorts;
  ctx.fillRect(p.x - 9, y + 2, 18, 9);
  const grad = ctx.createRadialGradient(p.x - 5, y - 6, 2, p.x, y - 4, 17);
  grad.addColorStop(0, team.shirt);
  grad.addColorStop(1, team.shirtDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, y - 4, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, y - 4, 15, 0, Math.PI * 2);
  ctx.stroke();

  // Head and hair.
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(p.x, y - 20, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20242a';
  ctx.beginPath();
  ctx.arc(p.x, y - 22, 8.5, Math.PI, Math.PI * 2);
  ctx.fill();

  // Shirt number, big and readable from the stands.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, y - 4);

  // Keeper gloves: two white dots at the sides.
  if (p.role === 'keeper') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x - 16, y - 2, 3.5, 0, Math.PI * 2);
    ctx.arc(p.x + 16, y - 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  const lift = ball.z;
  const y = ball.y - lift;
  drawShadow(ctx, ball.x, ball.y, 10, lift);
  // Classic panel ball: white with black pentagons suggested by dots.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#20242a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, y, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#20242a';
  ctx.beginPath();
  ctx.arc(ball.x, y, 2.6, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = ball.spin + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 6.4, y + Math.sin(a) * 6.4, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, state) {
  const w = 480;
  const h = 58;
  const x = (PITCH.width - w) / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(10,20,16,0.88)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText('GBC', x + 16, y + 19);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('GOLDEN BOOT', x + 58, y + 19);
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('AZR', x + w - 16, y + 19);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('AZURE ROVERS', x + w - 58, y + 19);

  // Big score in the middle, gold on dark.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffc93c';
  ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText(`${state.score.home} – ${state.score.away}`, x + w / 2, y + 21);

  // Clock and minute under the score.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`${matchClockText(state)}  •  ${matchMinute(state)}'`, x + w / 2, y + 45);
}

function drawBanner(ctx, title, subtitle, accent) {
  const w = 560;
  const h = 150;
  const x = (PITCH.width - w) / 2;
  const y = (PITCH.height - h) / 2 - 30;
  ctx.fillStyle = 'rgba(8,18,14,0.9)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(title, PITCH.width / 2, y + 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(subtitle, PITCH.width / 2, y + 108);
}

function drawKickoff(ctx, state) {
  const dots = Math.ceil(state.phaseTimer * 2);
  const label = dots > 2 ? 'READY…' : dots > 1 ? 'SET…' : 'KICK OFF!';
  drawBanner(ctx, 'GOLDEN BOOT CLUB', `${label}  —  ${TEAMS.home.name} vs ${TEAMS.away.name}`, '#ffc93c');
}

function drawGoalBanner(ctx, state) {
  const team = TEAMS[state.lastGoalTeam];
  drawBanner(ctx, 'GOAL!', `${team.name} scores  •  ${state.score.home} – ${state.score.away}`, team.shirt);
}

function drawFullTime(ctx, state) {
  const w = 620;
  const h = 300;
  const x = (PITCH.width - w) / 2;
  const y = (PITCH.height - h) / 2 - 40;
  ctx.fillStyle = 'rgba(8,18,14,0.93)';
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffc93c';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('FULL TIME', PITCH.width / 2, y + 56);

  const winner =
    state.score.home > state.score.away
      ? `${TEAMS.home.name} win the derby!`
      : state.score.home < state.score.away
        ? `${TEAMS.away.name} steal it late!`
        : 'Honours even — a proper derby draw.';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.home.short} ${state.score.home} – ${state.score.away} ${TEAMS.away.short}`, PITCH.width / 2, y + 116);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(winner, PITCH.width / 2, y + 152);

  const stats = `Shots  ${state.stats.homeShots}–${state.stats.awayShots}    Passes  ${state.stats.homePasses}–${state.stats.awayPasses}`;
  ctx.fillStyle = '#c9d4cc';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(stats, PITCH.width / 2, y + 188);

  // The Play Again button (the game loop reads its rectangle for clicks).
  const bw = 260;
  const bh = 54;
  const bx = PITCH.width / 2 - bw / 2;
  const by = y + h - 78;
  ctx.fillStyle = '#ffc93c';
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.fillStyle = '#14264a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('▶  PLAY AGAIN', PITCH.width / 2, by + bh / 2 + 1);
  return { x: bx, y: by, w: bw, h: bh };
}

function drawHelp(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '15px system-ui, sans-serif';
  const line = state.demo
    ? 'Demo match — both sides play themselves. Press any key to take control of Golden Boot.'
    : 'Move WASD / Arrows  •  Shoot Space or click  •  Pass X or right-click  •  M mute';
  ctx.fillText(line, PITCH.width / 2, PITCH.height - 9);
  // Little crowd dots along the top stand, twinkling with excitement.
  for (let i = 0; i < 90; i++) {
    const cx = 30 + ((i * 137) % (PITCH.width - 60));
    const cy = 4 + ((i * 53) % 8);
    const hue = (i * 47) % 360;
    ctx.fillStyle = `hsl(${hue} 70% ${55 + Math.sin(i + state.clock * 3) * 8}%)`;
    ctx.fillRect(cx, cy, 5, 5);
  }
}

export function playAgainRect() {
  const w = 620;
  const h = 300;
  const y = (PITCH.height - h) / 2 - 40;
  const bw = 260;
  const bh = 54;
  return { x: PITCH.width / 2 - bw / 2, y: y + h - 78, w: bw, h: bh };
}

export function render(ctx, state, time) {
  ctx.clearRect(0, 0, PITCH.width, PITCH.height);
  drawPitch(ctx, time);
  drawGoals(ctx);

  // Draw order: players sorted by y so nearer ones overlap correctly.
  const ordered = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of ordered) drawPlayer(ctx, p, p === state.controlled, time);
  drawBall(ctx, state.ball);

  drawScoreboard(ctx, state);
  drawHelp(ctx, state);

  if (state.phase === PHASE.KICKOFF) drawKickoff(ctx, state);
  else if (state.phase === PHASE.GOAL) drawGoalBanner(ctx, state);
  else if (state.phase === PHASE.FULLTIME) drawFullTime(ctx, state);

  // Goal flash: a quick gold wash over the whole frame.
  if (state.goalFlash > 0) {
    ctx.fillStyle = `rgba(255,201,60,${state.goalFlash * 0.18})`;
    ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  }
}
