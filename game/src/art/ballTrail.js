// ballTrail.js — the golden triangle the passing chains draw on the
// pitch while they burn. (The struck ball's own arc lives with the
// pitch layer in pitch.js, which replays its physics backwards.)

import { INK } from '../engine/config.js';
import { project } from './project.js';

// drawGoldenTriangles — v1.16: the passing chain, drawn on the pitch
// while it is built and while it burns: numbered gold nodes, dashed
// gold lines between them; when the third pass lands the triangle
// closes, fills with light and names what it bought. Read entirely
// off the match's own triangle state.
// v1.18: the nodes stand where each pass was RECEIVED — at the
// receiver's feet, the ball's own ground point at the touch — so the
// dashed line is the ball's own path, foot to foot; and while the
// harbour-bend strike it bought is in flight, one more dashed leg
// runs from the last node to the boot the strike left, where the
// ball's trail ribbon takes over: pass path and shot, one line.
export function drawGoldenTriangles(ctx, match) {
  if (!match.tri) return;
  for (let t = 0; t < 2; t++) {
    const tri = match.tri[t];
    let pts = null, lit = false;
    if (tri.verts && (tri.lit > 0 || tri.afterglow > 0)) {
      pts = tri.verts;
      lit = true;
    } else if (tri.points.length >= 1) {
      pts = [...tri.points];
      const o = match.ball.owner;
      if (o && o.team === t && !o.isKeeper) pts.push({ x: o.x, y: o.y });
      if (pts.length < 2) pts = null;
    }
    if (!pts) continue;
    const scr = pts.map((p) => project(p.x, p.y));
    ctx.save();
    if (lit) {
      ctx.beginPath();
      ctx.moveTo(scr[0].x, scr[0].y + 2);
      for (let i = 1; i < scr.length; i++) ctx.lineTo(scr[i].x, scr[i].y + 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(242,178,52,0.10)';
      ctx.fill();
    }
    ctx.strokeStyle = lit ? 'rgba(242,178,52,0.95)' : 'rgba(242,178,52,0.55)';
    ctx.lineWidth = lit ? 2.4 : 1.8;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(scr[0].x, scr[0].y + 2);
    for (let i = 1; i < scr.length; i++) ctx.lineTo(scr[i].x, scr[i].y + 2);
    if (lit) ctx.closePath();
    ctx.stroke();
    // v1.18: while this side's harbour-bend strike is in the air, one
    // more dashed leg runs from the third node to the point the strike
    // left the boot; the ball's own trail continues from there
    const b = match.ball;
    if (lit && tri.afterglow > 0 && !b.owner && b.strikeKind === 'bend'
      && b.lastTouch && b.lastTouch.team === t && b.flightStart) {
      const fs = project(b.flightStart.x, b.flightStart.y);
      const last = scr[scr.length - 1];
      ctx.beginPath();
      ctx.moveTo(last.x, last.y + 2);
      ctx.lineTo(fs.x, fs.y + 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // the numbered nodes: where each pass of the chain was received,
    // at the feet of the man it landed with
    scr.forEach((p, i) => {
      ctx.beginPath(); ctx.arc(p.x, p.y + 2, 10, 0, Math.PI * 2);
      ctx.fillStyle = INK.gold; ctx.fill();
      ctx.strokeStyle = INK.tealDeep; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = INK.tealDeep;
      ctx.font = '700 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${i + 1}`, p.x, p.y + 6);
    });
    if (lit) {
      // the chip at the triangle's heart, saying what the light buys
      const cx = scr.reduce((s, p) => s + p.x, 0) / scr.length;
      const cy = scr.reduce((s, p) => s + p.y, 0) / scr.length;
      const label = '3-PASS TRIANGLE — BEND READY';
      ctx.font = '700 12px Georgia, serif';
      const cw = ctx.measureText(label).width + 18;
      const cx0 = Math.max(8, Math.min(1280 - cw - 8, cx - cw / 2));
      const cy0 = Math.max(150, cy - 44);
      ctx.fillStyle = 'rgba(4,9,18,0.88)';
      ctx.beginPath(); ctx.roundRect(cx0, cy0, cw, 19, 6); ctx.fill();
      ctx.fillStyle = INK.gold;
      ctx.fillRect(cx0 + 6, cy0 + 5, 3, 9);
      ctx.fillStyle = INK.cream;
      ctx.textAlign = 'center';
      ctx.fillText(label, cx0 + cw / 2 + 4, cy0 + 14);
    }
    ctx.restore();
  }
}
