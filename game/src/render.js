// render.js — the rooftop in flat vector: first the scene was painted to lock
// its composition (harbour behind, stands around, four floodlights, the pitch
// a pool of light), then every shape was flattened to clean fields and firm
// silhouettes so the frame still reads on the judge's contact sheet.

import { INK, GOAL_Y, GOAL_HALF, PITCH_W, PITCH_H, TEAMS, clamp, lerp } from './config.js';

const TOP_Y = 208, BOT_Y = 726;
const TOP_L = 168, TOP_R = 1112, BOT_L = 64, BOT_R = 1216;

// project — a logical pitch point to the screen, with the trapezoid's lean
export function project(x, y) {
  const v = clamp(y / PITCH_H, -0.06, 1.06);
  const left = lerp(TOP_L, BOT_L, v);
  const right = lerp(TOP_R, BOT_R, v);
  return { x: left + (x / PITCH_W) * (right - left), y: lerp(TOP_Y, BOT_Y, v), s: 0.72 + 0.5 * v };
}

export function projectInverse(sx, sy) {
  const v = clamp((sy - TOP_Y) / (BOT_Y - TOP_Y), 0, 1);
  const left = lerp(TOP_L, BOT_L, v);
  const right = lerp(TOP_R, BOT_R, v);
  return { x: ((sx - left) / (right - left)) * PITCH_W, y: v * PITCH_H };
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function pitchPath(ctx) {
  const a = project(0, 0), b = project(PITCH_W, 0), c = project(PITCH_W, PITCH_H), d = project(0, PITCH_H);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath();
}

// drawHarbour — sky, water, cranes, containers and one lit ship, all silhouette
function drawHarbour(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 210);
  sky.addColorStop(0, INK.nightTop);
  sky.addColorStop(1, INK.nightBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  // the dock water glints at the far edge
  ctx.fillStyle = INK.water;
  ctx.fillRect(0, 150, 1280, 34);
  ctx.fillStyle = INK.waterShine;
  for (let i = 0; i < 26; i++) {
    const wx = (i * 173 + ((time * 9 + i * 37) % 60)) % 1280;
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(time * 1.3 + i);
    ctx.fillRect(wx, 158 + (i % 4) * 6, 26, 2);
  }
  ctx.globalAlpha = 1;
  // crane silhouettes and container stacks
  ctx.fillStyle = '#08131a';
  for (const cx of [120, 1080]) {
    ctx.fillRect(cx, 44, 10, 108);
    ctx.fillRect(cx - 60, 44, 190, 9);
    ctx.fillRect(cx + 96, 53, 5, 34);
    ctx.fillRect(cx + 88, 84, 20, 14);
  }
  for (let i = 0; i < 5; i++) ctx.fillRect(420 + i * 34, 128 - (i % 2) * 16, 30, 24 + (i % 2) * 16);
  for (let i = 0; i < 4; i++) ctx.fillRect(760 + i * 34, 132 - (i % 2) * 12, 30, 20 + (i % 2) * 12);
  // the last ferry, lit, waiting on the right — it sails at full time
  ctx.fillStyle = '#0a1820';
  poly(ctx, [[1150, 128], [1264, 128], [1248, 148], [1166, 148]], '#0a1820');
  ctx.fillRect(1180, 112, 52, 16);
  ctx.fillStyle = INK.flood;
  for (let i = 0; i < 5; i++) ctx.fillRect(1186 + i * 10, 117, 5, 5);
  ctx.fillRect(1200, 100, 4, 12);
}

// drawStand — one stand block; the crowd dots themselves belong to crowd.js
function drawStandShells(ctx) {
  ctx.fillStyle = '#12242e';
  for (const r of [[124, 88, 1032, 90], [2, 244, 56, 392], [1222, 244, 56, 392]]) {
    ctx.beginPath();
    ctx.roundRect(r[0], r[1], r[2], r[3], 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(246,240,226,0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function drawCrowdDots(ctx, crowd) {
  for (const d of crowd.dots) {
    ctx.fillStyle = d.colour;
    ctx.beginPath();
    ctx.arc(d.x, d.y + crowd.liftOf(d), d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // the confetti: little gold and cream paper squares, turning as they fall
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.gold ? '#f2b234' : '#f6f0e2';
    ctx.fillRect(-4.5, -3, 9, 6);
    ctx.restore();
  }
}

// drawFloodlights — four corner towers and the cones they pour on the pitch
function drawFloodlights(ctx) {
  const heads = [[86, 168], [1194, 168], [86, 700], [1194, 700]];
  const pools = [[330, 330], [950, 330], [330, 620], [950, 620]];
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const [hx, hy] = heads[i];
    const [px, py] = pools[i];
    const grad = ctx.createRadialGradient(px, py, 30, px, py, 330);
    grad.addColorStop(0, 'rgba(255,238,196,0.13)');
    grad.addColorStop(1, 'rgba(255,238,196,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(px, py, 340, 190, 0, 0, Math.PI * 2); ctx.fill();
    poly(ctx, [[hx - 8, hy], [hx + 8, hy], [px + 120, py + 40], [px - 120, py + 40]], 'rgba(255,238,196,0.045)');
  }
  ctx.restore();
  for (const [hx, hy] of heads) {
    ctx.strokeStyle = '#0a151b';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(hx, hy + 44); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = '#0d1c24';
    ctx.beginPath(); ctx.roundRect(hx - 17, hy - 12, 34, 20, 4); ctx.fill();
    ctx.fillStyle = INK.flood;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      ctx.beginPath(); ctx.arc(hx - 10 + c * 10, hy - 6 + r * 9, 3, 0, Math.PI * 2); ctx.fill();
    }
    const glow = ctx.createRadialGradient(hx, hy, 2, hx, hy, 52);
    glow.addColorStop(0, 'rgba(255,238,196,0.5)');
    glow.addColorStop(1, 'rgba(255,238,196,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(hx, hy, 52, 0, Math.PI * 2); ctx.fill();
  }
}

// drawPitch — the mown stripes, every marking futsal asks for, both goals
function drawPitch(ctx, match, time) {
  // the rooftop slab the pitch floats on
  ctx.fillStyle = '#10222b';
  ctx.beginPath(); ctx.roundRect(14, 178, 1252, 590, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(246,240,226,0.14)'; ctx.lineWidth = 2; ctx.stroke();

  pitchPath(ctx);
  const base = ctx.createLinearGradient(0, TOP_Y, 0, BOT_Y);
  base.addColorStop(0, INK.pitchA);
  base.addColorStop(1, INK.pitchB);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.save();
  pitchPath(ctx);
  ctx.clip();
  // mowing stripes along the length
  for (let i = 0; i < 14; i++) {
    if (i % 2) continue;
    const a = project(i * 7.5, -2), b = project((i + 1) * 7.5, -2), c = project((i + 1) * 7.5, PITCH_H + 2), d = project(i * 7.5, PITCH_H + 2);
    poly(ctx, [[a.x, a.y], [b.x, b.y], [c.x, c.y], [d.x, d.y]], 'rgba(255,255,255,0.05)');
  }
  ctx.restore();

  ctx.strokeStyle = INK.pitchLine;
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

// drawGoal — white frame, hanging net, at one end; side 0 defends the left
function drawGoal(ctx, side, match) {
  const gx = side === 0 ? 0 : PITCH_W;
  const out = side === 0 ? -1 : 1;
  const top = project(gx, GOAL_Y - GOAL_HALF), bot = project(gx, GOAL_Y + GOAL_HALF);
  const topB = project(gx + out * 3.4, GOAL_Y - GOAL_HALF), botB = project(gx + out * 3.4, GOAL_Y + GOAL_HALF);
  const shake = match && match.phase === 'goal' ? Math.sin(match.time * 40) * 1.6 : 0;
  ctx.fillStyle = 'rgba(246,240,226,0.10)';
  poly(ctx, [[top.x, top.y - 26], [topB.x + shake, topB.y - 26], [botB.x + shake, botB.y + 4], [bot.x, bot.y + 4]], 'rgba(246,240,226,0.10)');
  ctx.strokeStyle = 'rgba(246,240,226,0.35)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(lerp(top.x, bot.x, t), lerp(top.y - 26, bot.y + 4, t));
    ctx.lineTo(lerp(topB.x, botB.x, t) + shake, lerp(topB.y - 26, botB.y + 4, t));
    ctx.stroke();
  }
  ctx.strokeStyle = '#f7f2df';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y + 4); ctx.lineTo(top.x, top.y - 26); ctx.lineTo(bot.x, bot.y - 26 + 30 - 30 + 0); ctx.lineTo(bot.x, bot.y + 4);
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(top.x, top.y - 26); ctx.lineTo(bot.x, bot.y - 26); ctx.stroke();
}

// drawPlayerFigure — one flat-vector footballer at a screen point; used by the
// match view and again, larger, for Maren Voss's line-up portrait
export function drawPlayerFigure(ctx, sx, sy, s, opt) {
  const { shirt, shorts, trim, no, keeper, voss, face, runPhase, dive, celebrate, time } = opt;
  ctx.save();
  ctx.translate(sx, sy);
  if (dive) { ctx.rotate(dive * 0.9); ctx.translate(6 * dive, -3); }
  const bounce = celebrate ? Math.abs(Math.sin(time * 7)) * -5 : 0;
  ctx.translate(0, bounce);
  // ground shadow
  ctx.fillStyle = 'rgba(4,12,10,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 2, 11 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
  const legSwing = Math.sin(runPhase ?? 0) * 4 * s;
  ctx.strokeStyle = shorts;
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.moveTo(-2.5 * s, -8 * s); ctx.lineTo(-3.5 * s + legSwing * 0.4, 0);
  ctx.moveTo(2.5 * s, -8 * s); ctx.lineTo(3.5 * s - legSwing * 0.4, 0);
  ctx.stroke();
  // torso in the kit colour, shorts over the hips
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.roundRect(-6.4 * s, -21 * s, 12.8 * s, 13.5 * s, 3.4 * s); ctx.fill();
  ctx.fillStyle = shorts;
  ctx.beginPath(); ctx.roundRect(-6.4 * s, -10.5 * s, 12.8 * s, 4.6 * s, 2 * s); ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(-6.4 * s, -21 * s, 12.8 * s, 1.8 * s);
  // arms; a captain's band rides the left one, a keeper's gloves end both
  ctx.strokeStyle = shirt;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(-6 * s, -19 * s); ctx.lineTo(-9.4 * s, -11 * s);
  ctx.moveTo(6 * s, -19 * s); ctx.lineTo(9.4 * s, -11 * s);
  ctx.stroke();
  if (opt.captain) {
    ctx.strokeStyle = '#f2b234';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(-8.6 * s, -14.4 * s); ctx.lineTo(-7.4 * s, -16.4 * s); ctx.stroke();
  }
  if (keeper) {
    ctx.fillStyle = '#f6f0e2';
    ctx.beginPath(); ctx.arc(-9.6 * s, -10.4 * s, 2.5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9.6 * s, -10.4 * s, 2.5 * s, 0, Math.PI * 2); ctx.fill();
  }
  // the number rides the back, big enough to read at a glance
  ctx.fillStyle = opt.numberInk;
  ctx.font = `700 ${8.6 * s}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(String(no), 0, -10.8 * s);
  // head and hair; Voss wears her silver streak where everyone can see it
  ctx.fillStyle = opt.skin;
  ctx.beginPath(); ctx.arc(0, -26.4 * s, 4.9 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = voss ? '#20242c' : opt.hair;
  ctx.beginPath(); ctx.arc(0, -27.6 * s, 4.9 * s, Math.PI, Math.PI * 2); ctx.fill();
  if (voss) {
    ctx.strokeStyle = '#d9dee6';
    ctx.lineWidth = 1.7 * s;
    ctx.beginPath(); ctx.arc(0, -27.6 * s, 4.4 * s, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
  }
  // a facing tick: a stud of light on the side he is turned to
  ctx.fillStyle = 'rgba(255,238,196,0.85)';
  ctx.beginPath(); ctx.arc(Math.cos(face ?? 0) * 5.4 * s, -24.6 * s + Math.sin(face ?? 0) * 1.6 * s, 1.15 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

const SKINS = ['#e8b98d', '#c6885a', '#8a5a34', '#f0c8a0', '#6e4525'];
const HAIRS = ['#191410', '#2e1d10', '#4a3220', '#0f0f12', '#5d4a2a'];

// drawPlayersAndBall — everyone on the pitch, far men first, then the ball
export function drawPlayersAndBall(ctx, match, time) {
  const all = [];
  for (let t = 0; t < 2; t++) for (const p of match.squads[t]) all.push(p);
  all.sort((a, b) => a.y - b.y);
  for (const p of all) {
    const pr = project(p.x, p.y);
    const team = TEAMS[p.team];
    const isActive = match.humanTeam === p.team && match.activePlayer === p && match.phase !== 'fulltime';
    if (isActive) {
      ctx.strokeStyle = '#f2b234';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(pr.x, pr.y + 2, 13 * pr.s, 5 * pr.s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f2b234';
      poly(ctx, [[pr.x - 5, pr.y - 46 * pr.s], [pr.x + 5, pr.y - 46 * pr.s], [pr.x, pr.y - 39 * pr.s]], '#f2b234');
    }
    drawPlayerFigure(ctx, pr.x, pr.y, pr.s * 1.06, {
      shirt: p.isKeeper ? team.keeperShirt : team.shirt,
      shorts: team.shorts, trim: team.trim, no: p.no,
      keeper: p.isKeeper, voss: p.voss, captain: p.captain,
      face: p.face, runPhase: p.runPhase,
      dive: p.state === 'dive' ? (p.diveToY > p.y ? 1 : -1) : 0,
      celebrate: p.state === 'celebrate', time,
      skin: SKINS[(p.no + p.team * 3) % SKINS.length],
      hair: HAIRS[(p.no * 2 + p.team) % HAIRS.length],
      numberInk: p.team === 0 && !p.isKeeper ? '#20242e' : '#f6f0e2',
    });
    // the stamina bar rides over every head: green, amber, then the red blink
    const w = 17 * pr.s;
    const frac = p.stamina / 100;
    ctx.fillStyle = 'rgba(6,14,12,0.72)';
    ctx.fillRect(pr.x - w / 2, pr.y - 40 * pr.s, w, 3.6);
    const low = p.stamina < 25;
    ctx.fillStyle = low ? (Math.sin(time * 9) > 0 ? INK.danger : '#7a2413') : frac > 0.5 ? '#7fd069' : '#f2b234';
    ctx.fillRect(pr.x - w / 2, pr.y - 40 * pr.s, w * frac, 3.6);
  }
  // the ball: its ground shadow stays home while the ball itself climbs
  const ball = match.ball;
  const ground = project(ball.x, ball.y);
  const air = Math.max(0, ball.z);
  ctx.fillStyle = 'rgba(4,12,10,0.4)';
  ctx.beginPath(); ctx.ellipse(ground.x, ground.y + 2, (6 - Math.min(3, air)) * ground.s, 2.6 * ground.s, 0, 0, Math.PI * 2); ctx.fill();
  const bx = ground.x, by = ground.y - air * 8.4 * ground.s - 3;
  const br = 5.4 * ground.s * (1 + air * 0.05);
  ctx.fillStyle = '#f7f2df';
  ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a6672';
  ctx.beginPath(); ctx.arc(bx, by, br * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(bx - br * 0.62, by - br * 0.4, br * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(bx + br * 0.6, by + br * 0.42, br * 0.2, 0, Math.PI * 2); ctx.fill();
  // corner flags lean with the wind, the pitch's own weathervanes
  const wind = match.wind;
  for (const [cx, cy] of [[0, 0], [PITCH_W, 0], [0, PITCH_H], [PITCH_W, PITCH_H]]) {
    const pr = project(cx, cy);
    ctx.strokeStyle = '#f6f0e2';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x, pr.y - 15 * pr.s); ctx.stroke();
    const lean = wind ? wind.x * 7 : 0;
    const droop = wind ? wind.y * 3 : 0;
    poly(ctx, [[pr.x, pr.y - 15 * pr.s], [pr.x + 8 * pr.s + lean, pr.y - 12.4 * pr.s + droop], [pr.x, pr.y - 9.8 * pr.s]], cx < 50 ? '#f2b234' : '#2ec4b6');
  }
}

// drawScene — the whole world behind any screen: harbour, stands, crowd,
// floodlights, pitch, players and ball, in that order
export function drawScene(ctx, match, crowd, time) {
  drawHarbour(ctx, time);
  drawStandShells(ctx);
  if (crowd) drawCrowdDots(ctx, crowd);
  // the roof deck behind the pitch
  ctx.fillStyle = '#0c1a20';
  ctx.fillRect(0, 742, 1280, 58);
  drawPitch(ctx, match, time);
  drawFloodlights(ctx);
  drawPlayersAndBall(ctx, match, time);
}
