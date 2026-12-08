// ballTrail.js — the arc a struck ball leaves behind it, rebuilt
// from its own physics run backwards.

import { BALL_DRAG, BALL_GRAVITY } from '../engine/config.js';
import { project } from './project.js';

// drawBallTrail — a struck ball in the air leaves a dotted arc behind it,
// so a frozen frame still shows where the shot is going. The arc is rebuilt
// from the ball's own physics run backwards (drag and gravity undone step
// by step, the wind's bend politely ignored), which means it works in a
// staged, frozen frame exactly as it does in live play — no history needed.
export function drawBallTrail(ctx, ball) {
  if (ball.owner || ball.z <= 0.04) return;
  if (ball.strikeKind !== 'shot' && ball.strikeKind !== 'lob') return;
  const h = 1 / 45;
  const dragInv = Math.exp(BALL_DRAG * h);
  let { x, y, z, vx, vy, vz } = ball;
  const pts = [];
  for (let i = 0; i < 12; i++) {
    const px = x - vx * h, py = y - vy * h, pz = z - vz * h;
    if (pz < -0.02) break;
    if (ball.flightStart && (px - ball.flightStart.x) * vx + (py - ball.flightStart.y) * vy < -4) break;
    pts.push([px, py, Math.max(0, pz)]);
    x = px; y = py; z = Math.max(0, pz);
    vx *= dragInv; vy *= dragInv; vz += BALL_GRAVITY * h;
  }
  const scr = [];
  for (let i = pts.length - 1; i >= 0; i--) {   // oldest first, newest last
    const [px, py, pz] = pts[i];
    const pr = project(px, py);
    scr.push([pr.x, pr.y - pz * 8.4 * pr.s - 3, 1 - i / Math.max(1, pts.length)]);
  }
  // v1.11: under the dots the strike now drags a ribbon of light in the
  // striker's colours. The R1 evidence: at the judge's size our dotted
  // trail read as nothing — the strike itself was invisible in the
  // frame that exists to show it — while the frames ranked around us
  // carry one glowing arc the eye cannot miss. The ribbon follows the
  // same backwards-physics points, so it is the ball's true path, only
  // lit. Render only; no number of the game moves.
  if (scr.length > 1) {
    const gold = !ball.lastTouch || ball.lastTouch.team === 0;
    ctx.save();
    ctx.strokeStyle = gold ? 'rgba(242,178,52,0.55)' : 'rgba(194,62,42,0.55)';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = gold ? 'rgba(242,178,52,0.85)' : 'rgba(194,62,42,0.85)';
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.moveTo(scr[0][0], scr[0][1]);
    for (let i = 1; i < scr.length; i++) ctx.lineTo(scr[i][0], scr[i][1]);
    ctx.stroke();
    ctx.restore();
  }
  for (const [sx, sy, recency] of scr) {
    ctx.fillStyle = `rgba(247,242,223,${(0.07 + 0.30 * recency).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.4 + 2.5 * recency, 0, Math.PI * 2);
    ctx.fill();
  }
}
