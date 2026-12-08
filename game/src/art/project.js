// project.js — the roof's geometry: the trapezoid projection, the
// colour walks the dying light is mixed with, and the canvas
// helpers every painter shares.

import { PITCH_W, PITCH_H, clamp, lerp } from '../engine/config.js';

export const TOP_Y = 208, BOT_Y = 726;
export const TOP_L = 168, TOP_R = 1112, BOT_L = 64, BOT_R = 1216;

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

// mixHex — walk one #rrggbb colour toward another by t; the dying light is
// mixed into every surface, never painted over, so each thing keeps its hue
export function mixHex(hex, target, t) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(target.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

// shadeOf — a kit colour's own darker or lighter tone, for two-tone shading
export function shadeOf(hex, f) { return f < 0 ? mixHex(hex, '#000000', -f) : mixHex(hex, '#ffffff', f); }

// grain — a small deterministic hash, so painted texture never flickers
// between runs (no Math.random anywhere in the render path)
export function grain(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

export function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function pitchPath(ctx) {
  const a = project(0, 0), b = project(PITCH_W, 0), c = project(PITCH_W, PITCH_H), d = project(0, PITCH_H);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath();
}
