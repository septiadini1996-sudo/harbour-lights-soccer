// ballTrail.js — the golden triangle the passing chains draw on the
// pitch while they burn. (The struck ball's own arc lives with the
// pitch layer in pitch.js, which replays its physics backwards.)

import { INK } from '../engine/config.js';
import { project } from './project.js';

// drawGoldenTriangles — v1.16: the passing chain drawn while it is
// built and while it burns; the third pass closes it, fills it with
// light and names what it bought. Read off the match's own state.
// v1.18: nodes stand where each pass was RECEIVED, so the dashed
// line is the ball's own path, foot to foot; one more dashed leg
// runs from the last node to the boot the bought strike left.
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
    // v1.18: while the bought bend is in the air, the dashed leg to
    // the point the strike left the boot; the trail continues from there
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
    // the numbered nodes, at the feet of the man each pass landed with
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
      // the chip at the triangle's heart, saying what the light buys.
      // v1.22: placed where it covers nobody — the heart's own anchor
      // sat on the Dockside No.9's face in v1.21's frame. Each anchor
      // ringing the heart is scored by covered area; the first that
      // covers nothing wins, or the one covering least.
      const cx = scr.reduce((s, p) => s + p.x, 0) / scr.length;
      const cy = scr.reduce((s, p) => s + p.y, 0) / scr.length;
      const label = '3-PASS TRIANGLE — BEND READY';
      ctx.font = '700 12px Georgia, serif';
      const cw = ctx.measureText(label).width + 18;
      const obstacles = [];
      for (const sq of match.squads) for (const p of sq) {
        const pr = project(p.x, p.y);
        obstacles.push([pr.x - 27 * pr.s, pr.y - 102 * pr.s, pr.x + 27 * pr.s, pr.y + 6]);
      }
      for (const p of scr) obstacles.push([p.x - 14, p.y - 10, p.x + 14, p.y + 16]);
      const bp = project(match.ball.x, match.ball.y);
      obstacles.push([bp.x - 130, bp.y - 46, bp.x + 130, bp.y + 18]);
      const anchors = [
        [cx - cw / 2, cy - 44], [cx - cw / 2, cy - 98], [cx - cw - 34, cy - 88],
        [cx - cw - 130, cy - 52], [cx - cw / 2, cy + 36], [cx - cw - 34, cy - 56],
        [cx + 34, cy - 56], [cx - cw / 2, cy - 148],
      ];
      let cx0 = anchors[0][0], cy0 = anchors[0][1], least = Infinity;
      for (const [ax, ay] of anchors) {
        const x0 = Math.max(8, Math.min(1280 - cw - 8, ax));
        const y0 = Math.max(104, Math.min(724, ay));
        let covered = 0;
        for (const [ox0, oy0, ox1, oy1] of obstacles) {
          covered += Math.max(0, Math.min(x0 + cw, ox1) - Math.max(x0, ox0))
            * Math.max(0, Math.min(y0 + 19, oy1) - Math.max(y0, oy0));
        }
        if (covered < least) { least = covered; cx0 = x0; cy0 = y0; if (covered === 0) break; }
      }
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
