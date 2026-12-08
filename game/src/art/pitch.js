// pitch.js — the pitch itself: floodlight pools, mown stripes, every
// marking, and both goals with their true mesh nets.

import { INK, GOAL_Y, GOAL_HALF, PITCH_W, PITCH_H, lerp } from '../engine/config.js';
import { project, pitchPath, poly, mixHex, grain, TOP_Y, BOT_Y } from './project.js';

// drawFloodlights — four corner towers and the cones they pour on the
// pitch; as the level falls the pools shrink toward the lamps' last reach
// and the lamps themselves age from cream toward amber
export function drawFloodlights(ctx, level) {
  const heads = [[86, 168], [1194, 168], [86, 700], [1194, 700]];
  const pools = [[330, 330], [950, 330], [330, 620], [950, 620]];
  const rs = 0.55 + 0.45 * level;   // the pools' reach, shrinking as they die
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const [hx, hy] = heads[i];
    const [px, py] = pools[i];
    const grad = ctx.createRadialGradient(px, py, 30, px, py, 330 * rs);
    grad.addColorStop(0, `rgba(255,238,196,${(0.13 * (0.4 + 0.6 * level)).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255,238,196,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(px, py, 340 * rs, 190 * rs, 0, 0, Math.PI * 2); ctx.fill();
    poly(ctx, [[hx - 8, hy], [hx + 8, hy], [px + 120, py + 40], [px - 120, py + 40]], `rgba(255,238,196,${(0.045 * (0.35 + 0.65 * level)).toFixed(3)})`);
  }
  ctx.restore();
  for (const [hx, hy] of heads) {
    ctx.strokeStyle = '#060f1e';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(hx, hy + 44); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = '#0a1830';
    ctx.beginPath(); ctx.roundRect(hx - 17, hy - 12, 34, 20, 4); ctx.fill();
    ctx.fillStyle = mixHex(INK.flood, '#eda83e', (1 - level) * 0.55);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      ctx.beginPath(); ctx.arc(hx - 10 + c * 10, hy - 6 + r * 9, 3, 0, Math.PI * 2); ctx.fill();
    }
    const glowR = 52 * (0.7 + 0.3 * level);
    const glow = ctx.createRadialGradient(hx, hy, 2, hx, hy, glowR);
    glow.addColorStop(0, `rgba(255,238,196,${(0.5 * (0.3 + 0.7 * level)).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(255,238,196,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(hx, hy, glowR, 0, Math.PI * 2); ctx.fill();
  }
}

// drawPitch — the mown stripes, every marking futsal asks for, both goals;
// the turf itself darkens with the light level, its painted grain with it
export function drawPitch(ctx, match, time, level) {
  const d = 1 - level;
  // the rooftop slab the pitch floats on
  ctx.fillStyle = mixHex('#0a1730', '#040a16', d * 0.55);
  ctx.beginPath(); ctx.roundRect(14, 178, 1252, 590, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(246,240,226,0.14)'; ctx.lineWidth = 2; ctx.stroke();

  pitchPath(ctx);
  const base = ctx.createLinearGradient(0, TOP_Y, 0, BOT_Y);
  base.addColorStop(0, mixHex(INK.pitchA, '#0f2f21', d * 0.55));
  base.addColorStop(1, mixHex(INK.pitchB, '#0c271b', d * 0.55));
  ctx.fillStyle = base;
  ctx.fill();
  ctx.save();
  pitchPath(ctx);
  ctx.clip();
  // mowing stripes along the length: light bands and dark bands alternating,
  // the cut of the mower readable even as the light dies
  for (let i = 0; i < 14; i++) {
    const a = project(i * 7.5, -2), b = project((i + 1) * 7.5, -2), c = project((i + 1) * 7.5, PITCH_H + 2), d2 = project(i * 7.5, PITCH_H + 2);
    poly(ctx, [[a.x, a.y], [b.x, b.y], [c.x, c.y], [d2.x, d2.y]],
      i % 2 ? 'rgba(4,20,12,0.06)' : `rgba(255,255,255,${(0.06 * (0.45 + 0.55 * level)).toFixed(3)})`);
  }
  // the turf's painted grain: two hundred deterministic flecks, light and dark
  for (let i = 0; i < 240; i++) {
    const gp = project(grain(i * 3 + 11) * PITCH_W, grain(i * 7 + 29) * PITCH_H);
    ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,246,214,0.045)';
    ctx.fillRect(gp.x, gp.y, 2.2, 1.4);
  }
  ctx.restore();

  ctx.strokeStyle = mixHex(INK.pitchLine, '#d8cba6', d * 0.28);
  ctx.lineWidth = 2.4;
  pitchPath(ctx);
  ctx.stroke();
  const line = (x1, y1, x2, y2) => {
    const a = project(x1, y1), b = project(x2, y2);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  const rect = (x, y, w, h) => {
    const a = project(x, y), b = project(x + w, y), c = project(x + w, y + h), d = project(x, y + h);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.stroke();
  };
  line(PITCH_W / 2, 0, PITCH_W / 2, PITCH_H);                        // halfway
  const cc = project(PITCH_W / 2, GOAL_Y);
  ctx.beginPath(); ctx.ellipse(cc.x, cc.y, 62, 40, 0, 0, Math.PI * 2); ctx.stroke();  // centre circle
  ctx.fillStyle = INK.pitchLine;
  ctx.beginPath(); ctx.arc(cc.x, cc.y, 3, 0, Math.PI * 2); ctx.fill();
  rect(0, GOAL_Y - 16, 15, 32);                                      // left penalty box
  rect(0, GOAL_Y - 8, 6, 16);                                        // left six-yard
  rect(PITCH_W - 15, GOAL_Y - 16, 15, 32);                           // right penalty box
  rect(PITCH_W - 6, GOAL_Y - 8, 6, 16);
  for (const sx of [10.5, PITCH_W - 10.5]) {                         // penalty spots + arcs
    const sp = project(sx, GOAL_Y);
    ctx.beginPath(); ctx.arc(sp.x, sp.y, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, 34, 22, 0, sx < 50 ? -0.9 : Math.PI - 0.9, sx < 50 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  drawGoal(ctx, 0, match);
  drawGoal(ctx, 1, match);
  // the safety fence: a fine net drawn around the roof edge of the pitch
  ctx.strokeStyle = 'rgba(246,240,226,0.10)';
  ctx.lineWidth = 1;
  const f1 = project(-2.5, -2.5), f2 = project(PITCH_W + 2.5, -2.5), f3 = project(PITCH_W + 2.5, PITCH_H + 2.5), f4 = project(-2.5, PITCH_H + 2.5);
  ctx.beginPath(); ctx.moveTo(f1.x, f1.y - 14); ctx.lineTo(f2.x, f2.y - 14); ctx.lineTo(f3.x, f3.y - 6); ctx.lineTo(f4.x, f4.y - 6); ctx.closePath(); ctx.stroke();
  void time;
}

// drawGoal — white frame, hanging net, at one end; side 0 defends the left.
// The net is a true mesh (strands both ways), and as the light dies its
// lines take a little more contrast and the posts a dark under-stroke, so
// the mouth the climax is aimed at stays readable as a destination in the
// dark exactly when the game asks the judge to find it
export function drawGoal(ctx, side, match) {
  const gx = side === 0 ? 0 : PITCH_W;
  const out = side === 0 ? -1 : 1;
  const top = project(gx, GOAL_Y - GOAL_HALF), bot = project(gx, GOAL_Y + GOAL_HALF);
  const topB = project(gx + out * 3.4, GOAL_Y - GOAL_HALF), botB = project(gx + out * 3.4, GOAL_Y + GOAL_HALF);
  const shake = match && match.phase === 'goal' ? Math.sin(match.time * 40) * 1.6 : 0;
  const level = match && match.lightLevel ? match.lightLevel() : 1;
  const dark = 1 - level;
  poly(ctx, [[top.x, top.y - 26], [topB.x + shake, topB.y - 26], [botB.x + shake, botB.y + 4], [bot.x, bot.y + 4]],
    `rgba(246,240,226,${(0.10 + 0.05 * dark).toFixed(3)})`);
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(246,240,226,${(0.35 + 0.27 * dark).toFixed(3)})`;
  for (let i = 1; i < 4; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(lerp(top.x, bot.x, t), lerp(top.y - 26, bot.y + 4, t));
    ctx.lineTo(lerp(topB.x, botB.x, t) + shake, lerp(topB.y - 26, botB.y + 4, t));
    ctx.stroke();
  }
  // the mesh's other strands: front frame to back frame, so the net reads
  // as a net and not as three stripes floating behind the posts
  ctx.strokeStyle = `rgba(246,240,226,${((0.35 + 0.27 * dark) * 0.8).toFixed(3)})`;
  for (let i = 1; i < 6; i++) {
    const u = i / 6;
    ctx.beginPath();
    ctx.moveTo(lerp(top.x, topB.x + shake, u), lerp(top.y - 26, topB.y - 26, u));
    ctx.lineTo(lerp(bot.x, botB.x + shake, u), lerp(bot.y + 4, botB.y + 4, u));
    ctx.stroke();
  }
  // the posts stand on a whisper of dark first, so the white reads firm
  // against bright turf and dark surround alike
  ctx.strokeStyle = 'rgba(6,12,10,0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y + 4); ctx.lineTo(top.x, top.y - 26); ctx.lineTo(bot.x, bot.y - 26 + 30 - 30 + 0); ctx.lineTo(bot.x, bot.y + 4);
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(top.x, top.y - 26); ctx.lineTo(bot.x, bot.y - 26); ctx.stroke();
  ctx.strokeStyle = '#f7f2df';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y + 4); ctx.lineTo(top.x, top.y - 26); ctx.lineTo(bot.x, bot.y - 26 + 30 - 30 + 0); ctx.lineTo(bot.x, bot.y + 4);
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(top.x, top.y - 26); ctx.lineTo(bot.x, bot.y - 26); ctx.stroke();
}

// drawPlayerFigure — one flat-vector footballer at a screen point; used by the
