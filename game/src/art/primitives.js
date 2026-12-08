// primitives.js — the paper the game writes on: cream sheets, the one
// text setter, wrapping, and a club shield of our own drawing.

import { INK } from '../engine/config.js';

export function paper(ctx, x, y, w, h, r = 12) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = INK.cream;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK.tealBind;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
}

export function text(ctx, str, x, y, opt = {}) {
  ctx.fillStyle = opt.color ?? INK.brownInk;
  ctx.font = `${opt.style ? `${opt.style} ` : ''}${opt.weight ?? 400} ${opt.size ?? 15}px ${opt.font ?? 'Georgia, serif'}`;
  ctx.textAlign = opt.align ?? 'left';
  ctx.fillText(str, x, y);
}

export function wrapText(ctx, str, x, y, maxW, lineH, opt = {}) {
  ctx.font = `${opt.weight ?? 400} ${opt.size ?? 15}px ${opt.font ?? 'Georgia, serif'}`;
  const words = str.split(' ');
  let lineStr = '', yy = y;
  for (const word of words) {
    const trial = lineStr ? lineStr + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && lineStr) {
      text(ctx, lineStr, x, yy, opt);
      lineStr = word; yy += lineH;
    } else lineStr = trial;
  }
  if (lineStr) text(ctx, lineStr, x, yy, opt);
  return yy + lineH;
}

// drawLightBoard — the biggest counter on the screen, in match and on menu:
// the ferry's light, draining with the combined 90:00 clock. v1.12: the
// wind rides in its middle now — the broadcast bar above took the score
// strip's room, and the compass that strip carried had to live somewhere
// a player still looks

// drawShield — a club crest of our own drawing: a plain shield, one
// letter, nothing borrowed. Gold shield and navy letter for Kestrel,
// brick shield and cream letter for Dockside.
export function drawShield(ctx, x, y, w, h, fill, letter, letterInk) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h * 0.58);
  ctx.quadraticCurveTo(x + w, y + h * 0.88, x + w / 2, y + h);
  ctx.quadraticCurveTo(x, y + h * 0.88, x, y + h * 0.58);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK.tealDeep;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, letter, x + w / 2, y + h * 0.62, { size: h * 0.52, weight: 700, align: 'center', color: letterInk });
}

// drawBroadcastBar — v1.12: the score wears broadcast dress, the way the
// reference final carries it — a cream bar across the top, a crest and a
// name for each side, the scores in navy boxes, and the clock in a red
// box at the centre where a television puts it
