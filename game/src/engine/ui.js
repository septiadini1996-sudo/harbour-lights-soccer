// ui.js — the button registry: every tap target the input layer can
// find, and the one red primary action.

import { INK } from './config.js';

export class UI {
  constructor() { this.buttons = []; }
  begin() { this.buttons.length = 0; }
  hit(px, py) {
    for (let i = this.buttons.length - 1; i >= 0; i--) {
      const b = this.buttons[i];
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b.id;
    }
    return null;
  }
  button(ctx, id, x, y, w, h, label, opt = {}) {
    const primary = opt.primary;
    // v1.12: the primary action wears the scheme's red, cream letters on
    // it — the reference final's KICK OFF treatment; secondary actions
    // stay cream paper bound in navy
    ctx.fillStyle = primary ? INK.danger : INK.cream;
    ctx.strokeStyle = INK.tealDeep;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = primary ? INK.cream : INK.brownInk;
    ctx.font = `700 ${opt.size ?? 17}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + (opt.size ?? 17) * 0.36);
    this.buttons.push({ id, x, y, w, h });
  }
}
