// touch.js — the iPad hands: a stick on the left, the verbs on the
// right.

import { INK } from '../engine/config.js';

// drawTouchControls — the iPad hands: a stick on the left, the verbs on the right
export function drawTouchControls(ctx, ui, input) {
  const stick = input.stick;
  ctx.fillStyle = 'rgba(246,240,226,0.10)';
  ctx.strokeStyle = 'rgba(246,240,226,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(110, 660, 62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const kx = 110 + (stick.active ? stick.dx * 34 : 0), ky = 660 + (stick.active ? stick.dy * 34 : 0);
  ctx.fillStyle = 'rgba(246,240,226,0.35)';
  ctx.beginPath(); ctx.arc(kx, ky, 26, 0, Math.PI * 2); ctx.fill();
  const defs = [
    ['t-pass', 1064, 690, 'PASS', INK.cream],
    ['t-shoot', 1168, 690, 'SHOOT', '#f2b234'],
    ['t-lob', 1064, 596, 'LOB', INK.cream],
    ['t-sprint', 1168, 596, 'SPRINT', INK.cream],
    ['t-switch', 1168, 502, 'SWITCH', INK.cream],
  ];
  for (const [id, x, y, label, fill] of defs) {
    ctx.fillStyle = fill === INK.cream ? 'rgba(246,240,226,0.85)' : fill;
    ctx.strokeStyle = INK.tealDeep;
    ctx.beginPath(); ctx.arc(x, y, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK.brownInk;
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 5);
    ui.buttons.push({ id, x: x - 40, y: y - 40, w: 80, h: 80 });
  }
}
