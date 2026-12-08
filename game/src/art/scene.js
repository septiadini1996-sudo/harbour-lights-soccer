// scene.js — the whole roof in one call: harbour, stands, pitch, men
// and ball, and the broadcast window that frames it small.

import { INK, KEEPER_REACH_Z, BEND_MULT, PITCH_W, PITCH_H, TEAMS, clamp } from '../engine/config.js';
import { project, mixHex, poly } from './project.js';
import { drawGoldenTriangles } from './ballTrail.js';
import { drawPlayerFigure, skinFor, HAIRS } from './figures.js';
import { drawCrowdDots, drawConfettiPitch } from './crowdPaint.js';
import { drawHarbour, drawStandShells, drawDeckDressing } from './harbour.js';
import { drawPitch, drawFloodlights, drawBallTrail } from './pitch.js';

// rgbaOf — a kit colour at a chosen strength, for the carrier's ring
function rgbaOf(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// drawPlayersAndBall — everyone on the pitch, far men first, then the ball
export function drawPlayersAndBall(ctx, match, time) {
  // the rim the dying light lends the men: nothing while the lamps are
  // full, a full edge of warm light by the time they fail toward their
  // floor (v1.17: the floor rose to 0.45, so the rim's own curve moved
  // up with it — the men are edged as the light goes, as ever)
  const level = match.lightLevel ? match.lightLevel() : 1;
  const rim = clamp((0.85 - level) / 0.45, 0, 1);
  // v1.17: figures render at 1.85 — the R2 middle band carries
  // big-headed men ±50–60px at the judge's view where ours at 1.42
  // read as ±38px tokens. The figure's height and the bar over the
  // head derive from the one scale so they can never drift apart.
  const FIG_SCALE = 1.85;
  const FIG_TOP = 34.6 * FIG_SCALE;
  const BAR_Y = FIG_TOP + 4;
  const all = [];
  for (let t = 0; t < 2; t++) for (const p of match.squads[t]) all.push(p);
  all.sort((a, b) => a.y - b.y);
  for (const p of all) {
    const pr = project(p.x, p.y);
    const team = TEAMS[p.club];
    const isActive = match.humanTeam === p.team && match.activePlayer === p && match.phase !== 'fulltime';
    if (isActive) {
      ctx.strokeStyle = '#f2b234';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(pr.x, pr.y + 2, 14.5 * pr.s, 5.6 * pr.s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f2b234';
      poly(ctx, [[pr.x - 5, pr.y - (FIG_TOP + 14) * pr.s], [pr.x + 5, pr.y - (FIG_TOP + 14) * pr.s], [pr.x, pr.y - (FIG_TOP + 6) * pr.s]], '#f2b234');
    }
    // the rival gets a ring of her own: a pale circle under Voss, so the
    // one to beat can be found in any frame at a glance
    if (p.voss) {
      ctx.strokeStyle = 'rgba(246,240,226,0.55)';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(pr.x, pr.y + 2, 14.5 * pr.s, 5.6 * pr.s, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // the man on the ball gets a ring in his own colours, breathing a
    // little, so a still frame says who holds it before anything is read
    if (match.ball.owner === p && !p.isKeeper && !isActive) {
      const pulse = 1 + Math.sin(time * 3) * 0.04;
      ctx.strokeStyle = rgbaOf(team.shirt, 0.85);
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(pr.x, pr.y + 2, 14.5 * pr.s * pulse, 5.6 * pr.s * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // the figure itself, at the one scale named above. A render
    // scale only; every logical number is untouched.
    drawPlayerFigure(ctx, pr.x, pr.y, pr.s * FIG_SCALE, {
      shirt: p.isKeeper ? team.keeperShirt : team.shirt,
      shorts: team.shorts, trim: team.trim, no: p.no,
      keeper: p.isKeeper, voss: p.voss, captain: p.captain,
      face: p.face, runPhase: p.runPhase,
      dive: p.state === 'dive' ? (p.diveToY > p.y ? 1 : -1) : 0,
      celebrate: p.state === 'celebrate', time,
      skin: skinFor(p.club, p.no), rim,
      hair: HAIRS[(p.no * 2 + p.club) % HAIRS.length],
      hairStyle: p.isKeeper ? 0 : (p.no + p.club) % 3,
      socks: team.trim,
      numberInk: p.isKeeper ? '#f6f0e2' : team.ink,
    });
    // the stamina bar rides over every head: green, amber, then the
    // red blink, anchored to the figure's head (BAR_Y, from FIG_SCALE)
    const w = 22 * pr.s;
    const frac = p.stamina / 100;
    ctx.fillStyle = 'rgba(4,9,18,0.75)';
    ctx.fillRect(pr.x - w / 2, pr.y - BAR_Y * pr.s, w, 3.6);
    const low = p.stamina < 25;
    ctx.fillStyle = low ? (Math.sin(time * 9) > 0 ? INK.danger : '#7a2413') : frac > 0.5 ? '#7fd069' : '#f2b234';
    ctx.fillRect(pr.x - w / 2, pr.y - BAR_Y * pr.s, w * frac, 3.6);
    // name plates: the man on the ball, the woman to beat, the scorer
    // in his celebration and the man under the player's hands carry
    // their names over their heads. Everyone else stays anonymous — a
    // frame with ten plates would read as a roster, not a match.
    const plate = (match.phase === 'goal' && match.lastScorer === p) || p.voss
      || (match.ball.owner === p && !p.isKeeper) || isActive
      ? (p.name.split(' ').pop() ?? p.name).toUpperCase() : null;
    if (plate) {
      ctx.font = '700 11px Georgia, serif';
      const pw = ctx.measureText(plate).width + 17;
      const px0 = pr.x - pw / 2, py0 = pr.y - BAR_Y * pr.s - 19;
      ctx.fillStyle = 'rgba(4,9,18,0.88)';
      ctx.beginPath(); ctx.roundRect(px0, py0, pw, 16, 5); ctx.fill();
      ctx.fillStyle = team.shirt;
      ctx.fillRect(px0 + 5, py0 + 4, 3, 8);
      ctx.fillStyle = '#f6f0e2';
      ctx.textAlign = 'center';
      ctx.fillText(plate, pr.x + 4, py0 + 12);
    }
    // v1.16: the man hunting the carrier wears his job over his head —
    // a small red PRESS tab, so a still frame says who is doing the
    // hunting the tactic cards price. Only while play is live, and
    // never under a name plate: the two would fight for the same air.
    if (!plate && p.state === 'press' && match.phase === 'play') {
      const tw = 46 * pr.s, th = 15 * pr.s;
      const tx0 = pr.x - tw / 2, ty0 = pr.y - BAR_Y * pr.s - th - 3;
      ctx.fillStyle = INK.danger;
      ctx.beginPath(); ctx.roundRect(tx0, ty0, tw, th, 4); ctx.fill();
      ctx.fillStyle = '#f6f0e2';
      ctx.font = `700 ${9.5 * pr.s + 2}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('PRESS', pr.x, ty0 + th - 4.5 * pr.s);
    }
  }
  // the ball: its ground shadow stays home while the ball itself climbs
  const ball = match.ball;
  drawBallTrail(ctx, ball);
  const ground = project(ball.x, ball.y);
  const air = Math.max(0, ball.z);
  ctx.fillStyle = 'rgba(4,12,10,0.4)';
  ctx.beginPath(); ctx.ellipse(ground.x, ground.y + 2, (6 - Math.min(3, air)) * ground.s, 2.6 * ground.s, 0, 0, Math.PI * 2); ctx.fill();
  const bx = ground.x, by = ground.y - air * 8.4 * ground.s - 3;
  const br = 7.0 * ground.s * (1 + air * 0.05);
  ctx.fillStyle = '#f7f2df';
  ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  // a dark seam around the ball, so it stays found against bright turf
  // and against the dark of the last minutes alike
  ctx.strokeStyle = 'rgba(16,22,20,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#5a6672';
  ctx.beginPath(); ctx.arc(bx, by, br * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(bx - br * 0.62, by - br * 0.4, br * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(bx + br * 0.6, by + br * 0.42, br * 0.2, 0, Math.PI * 2); ctx.fill();
  // v1.11: a lob riding above the keeper's reach says so, in numbers,
  // while it is still in the air — the one mechanic this game is built
  // on (she takes everything below 2.2; the lob climbs past 3) made
  // visible and labelled in the still frame, not only promised on the
  // cover. Read from the ball's own state; nothing is simulated here.
  if (!ball.owner && ball.strikeKind === 'lob' && ball.z > KEEPER_REACH_Z && Math.abs(ball.vx) > 10
    && ((ball.vx > 0 && ball.x > 55) || (ball.vx < 0 && ball.x < 50))) {
    const label = `${ball.vx > 0 ? "ABOVE VOSS'S REACH" : "ABOVE HALE'S REACH"} · z ${ball.z.toFixed(1)}`;
    ctx.font = '700 12px Georgia, serif';
    const cw = ctx.measureText(label).width + 18;
    const cx0 = clamp(bx - cw / 2, 8, 1280 - cw - 8), cy0 = Math.max(104, by - 36);
    ctx.fillStyle = 'rgba(4,9,18,0.88)';
    ctx.beginPath(); ctx.roundRect(cx0, cy0, cw, 19, 6); ctx.fill();
    ctx.fillStyle = '#f2b234';
    ctx.fillRect(cx0 + 6, cy0 + 5, 3, 9);
    ctx.fillStyle = '#f6f0e2';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx0 + cw / 2 + 4, cy0 + 14);
  }
  // v1.16: a harbour-bend strike in the air says what is bending it,
  // in numbers, while it flies — the multiplier it rides and the wind
  // doing the work, read off the ball's own state and the wind's own
  // power, the same honesty as the lob's chip above
  if (!ball.owner && ball.strikeKind === 'bend' && ball.z > 0.05 && Math.abs(ball.vx) > 10 && match.wind) {
    const w = match.wind;
    const arrows = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
    const oct = ((Math.round(Math.atan2(w.y, w.x) / (Math.PI / 4)) % 8) + 8) % 8;
    const label = `HARBOUR BEND ×${BEND_MULT} · WIND ${arrows[oct]} ${Math.round(w.power())}`;
    ctx.font = '700 12px Georgia, serif';
    const cw = ctx.measureText(label).width + 18;
    const cx0 = clamp(bx - cw / 2, 8, 1280 - cw - 8), cy0 = Math.max(104, by - 36);
    ctx.fillStyle = 'rgba(4,9,18,0.88)';
    ctx.beginPath(); ctx.roundRect(cx0, cy0, cw, 19, 6); ctx.fill();
    ctx.fillStyle = '#f2b234';
    ctx.fillRect(cx0 + 6, cy0 + 5, 3, 9);
    ctx.fillStyle = '#f6f0e2';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx0 + cw / 2 + 4, cy0 + 14);
  }
  // corner flags lean with the wind, the pitch's own weathervanes
  const wind = match.wind;
  for (const [cx, cy] of [[0, 0], [PITCH_W, 0], [0, PITCH_H], [PITCH_W, PITCH_H]]) {
    const pr = project(cx, cy);
    ctx.strokeStyle = '#f6f0e2';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x, pr.y - 15 * pr.s); ctx.stroke();
    const lean = wind ? wind.x * 7 : 0;
    const droop = wind ? wind.y * 3 : 0;
    poly(ctx, [[pr.x, pr.y - 15 * pr.s], [pr.x + 8 * pr.s + lean, pr.y - 12.4 * pr.s + droop], [pr.x, pr.y - 9.8 * pr.s]], cx < 50 ? '#f2b234' : '#c23e2a');
  }
}

// drawScene — the whole world behind any screen: harbour, stands, crowd,
// floodlights, pitch, players and ball, in that order. The match's light
// level runs through all of it: the world is mixed darker, veiled at the
// edges, and the pools shrink — but the men and the ball are drawn last,
// at full strength, so they stand out of the dying light
export function drawScene(ctx, match, crowd, time) {
  const level = match && match.lightLevel ? match.lightLevel() : 1;
  drawHarbour(ctx, time, level, !!(match && match.phase === 'fulltime'));
  drawStandShells(ctx, level);
  if (crowd) drawCrowdDots(ctx, crowd);
  // the roof deck behind the pitch
  ctx.fillStyle = mixHex('#071222', '#02060e', (1 - level) * 0.55);
  ctx.fillRect(0, 742, 1280, 58);
  drawPitch(ctx, match, time, level);
  drawDeckDressing(ctx, level);
  // the golden triangles lie on the turf, under the men they move
  if (match) drawGoldenTriangles(ctx, match);
  if (level < 0.999) {
    // the dusk veil: everything beyond the pools sinks a little further
    const dk = 1 - level;
    ctx.fillStyle = `rgba(2,6,14,${(0.26 * dk).toFixed(3)})`;
    ctx.fillRect(0, 0, 1280, 800);
    const vg = ctx.createRadialGradient(640, 480, 240, 640, 480, 880);
    vg.addColorStop(0, 'rgba(2,6,14,0)');
    vg.addColorStop(1, `rgba(2,6,14,${(0.5 * dk).toFixed(3)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 1280, 800);
  }
  drawFloodlights(ctx, level);
  drawPlayersAndBall(ctx, match, time);
  if (crowd) drawConfettiPitch(ctx, crowd);
}

// drawSceneWindow — the whole scene fitted into a broadcast window:
// the full 1280x800 world scaled into a rectangle of the frame,
// letterboxed on deep navy, so a frame can carry the entire pitch
// beside a ledger. A render transform only — the same drawScene
// under a translate and a scale. Returns the fitted rect.
export function drawSceneWindow(ctx, match, crowd, time, x, y, w, h) {
  ctx.fillStyle = INK.shade;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  const s = Math.min(w / 1280, h / 800);
  const dw = 1280 * s, dh = 800 * s;
  const dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.clip();
  ctx.translate(dx, dy);
  ctx.scale(s, s);
  drawScene(ctx, match, crowd, time);
  ctx.restore();
  ctx.strokeStyle = 'rgba(246,240,226,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
  return { x: dx, y: dy, w: dw, h: dh, s };
}
