// figures.js — one flat-vector footballer, and the ten skins dealt by
// name so no two men on the roof share a face's colour.

import { shadeOf } from './project.js';

// drawPlayerFigure — one flat-vector footballer at a screen point; used by the
// match view and again, larger, for Maren Voss's line-up portrait.
// v1.20: redrawn chibi, flat fields. v1.21: v1.19's planting (shadow
// 0.50, dark edges) re-derived for the chibi proportions.
// v1.22: the face finished — bigger eyes, brows and mouth per the
// man's business, seven haircuts by name, Voss's silver one streak.
export function drawPlayerFigure(ctx, sx, sy, s, opt) {
  const { shirt, shorts, trim, no, keeper, voss, face, runPhase, dive, celebrate, time } = opt;
  ctx.save();
  ctx.translate(sx, sy);
  if (dive) { ctx.rotate(dive * 0.9); ctx.translate(6 * dive, -3); }
  const bounce = celebrate ? Math.abs(Math.sin(time * 7)) * -9.5 : 0;
  ctx.translate(0, bounce);
  ctx.lineCap = 'round';
  // ground shadow at v1.19's 0.50, so the chibi is planted, not floating
  ctx.fillStyle = 'rgba(4,12,10,0.50)';
  ctx.beginPath(); ctx.ellipse(0, 2, 12.5 * s, 4.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  const legSwing = Math.sin(runPhase ?? 0) * 4 * s;
  // legs in three parts — thigh, sock, boot; chibi legs run shorter
  const sockCol = opt.socks ?? trim;
  for (const sgn of [-1, 1]) {
    const hx = 3.1 * sgn * s, hy = -8.2 * s;
    const fx = sgn * 4.3 * s - sgn * legSwing * 0.4, fy = 0;
    const kx = hx + (fx - hx) * 0.45, ky = hy + (fy - hy) * 0.45;
    const ax = hx + (fx - hx) * 0.9, ay = hy + (fy - hy) * 0.9;
    ctx.strokeStyle = shorts;
    ctx.lineWidth = 4.1 * s;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.strokeStyle = sockCol;
    ctx.lineWidth = 3.3 * s;
    ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.fillStyle = '#14100c';
    ctx.beginPath(); ctx.ellipse(fx, -0.5 * s, 3.1 * s, 1.8 * s, 0, 0, Math.PI * 2); ctx.fill();
    // the boot's second tone: a pale upper over the dark sole
    ctx.fillStyle = 'rgba(246,240,226,0.8)';
    ctx.beginPath(); ctx.ellipse(fx, -1.3 * s, 2.1 * s, 1.0 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  // torso two-tone, shorter and broader than the old man's; shorts over the hips
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.roundRect(-7.8 * s, -20.5 * s, 15.6 * s, 12.5 * s, 4.2 * s); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(-7.8 * s, -20.5 * s, 15.6 * s, 12.5 * s, 4.2 * s); ctx.clip();
  ctx.fillStyle = shadeOf(shirt, -0.20);
  ctx.fillRect(1.7 * s, -20.5 * s, 6.1 * s, 12.5 * s);
  ctx.fillStyle = shadeOf(shirt, 0.13);
  ctx.fillRect(-7.8 * s, -20.5 * s, 3.0 * s, 12.5 * s);
  ctx.restore();
  ctx.fillStyle = shorts;
  ctx.beginPath(); ctx.roundRect(-7.8 * s, -11.8 * s, 15.6 * s, 5.0 * s, 2.2 * s); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(-7.8 * s, -11.8 * s, 15.6 * s, 5.0 * s, 2.2 * s); ctx.clip();
  ctx.fillStyle = shadeOf(shorts, -0.22);
  ctx.fillRect(-7.8 * s, -9.0 * s, 15.6 * s, 2.2 * s);
  ctx.restore();
  ctx.fillStyle = trim;
  ctx.fillRect(-7.8 * s, -20.5 * s, 15.6 * s, 2.1 * s);
  // kit trim carried down the figure, so the kit reads as a kit at small size
  ctx.fillRect(6.3 * s, -20.5 * s, 1.5 * s, 11.0 * s);
  ctx.fillRect(-7.8 * s, -11.8 * s, 1.5 * s, 5.0 * s);
  ctx.fillRect(6.3 * s, -11.8 * s, 1.5 * s, 5.0 * s);
  // the torso's edge (v1.19): a thin dark line so the silhouette survives
  ctx.strokeStyle = 'rgba(8,12,10,0.40)';
  ctx.lineWidth = 1.1 * s;
  ctx.beginPath(); ctx.roundRect(-7.8 * s, -20.5 * s, 15.6 * s, 12.5 * s, 4.2 * s); ctx.stroke();
  // arms; a captain's band rides the left one, a keeper's gloves end both.
  // A scorer celebrates with both arms up — it reads in a frozen frame
  const armsUp = celebrate && !keeper;
  ctx.strokeStyle = shirt;
  ctx.lineWidth = 3.6 * s;
  ctx.beginPath();
  if (armsUp) {
    ctx.moveTo(-7.2 * s, -18.8 * s); ctx.lineTo(-13.4 * s, -29.8 * s);
    ctx.moveTo(7.2 * s, -18.8 * s); ctx.lineTo(13.4 * s, -29.8 * s);
  } else {
    ctx.moveTo(-7.4 * s, -18.4 * s); ctx.lineTo(-11.3 * s, -10.4 * s);
    ctx.moveTo(7.4 * s, -18.4 * s); ctx.lineTo(11.3 * s, -10.4 * s);
  }
  ctx.stroke();
  if (opt.captain) {
    // the band crosses the left arm whole, and rides it up when it goes up
    const band = armsUp ? [[-8.0, -24.9], [-12.0, -22.6]] : [[-7.4, -13.2], [-11.5, -15.3]];
    ctx.strokeStyle = '#f2b234';
    ctx.lineWidth = 3.8 * s;
    ctx.beginPath(); ctx.moveTo(band[0][0] * s, band[0][1] * s); ctx.lineTo(band[1][0] * s, band[1][1] * s); ctx.stroke();
    ctx.strokeStyle = '#f6f0e2';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath(); ctx.moveTo(band[0][0] * s, band[0][1] * s); ctx.lineTo(band[1][0] * s, band[1][1] * s); ctx.stroke();
  }
  if (keeper) {
    ctx.fillStyle = '#f6f0e2';
    ctx.beginPath(); ctx.arc(-11.5 * s, -9.8 * s, 3.0 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11.5 * s, -9.8 * s, 3.0 * s, 0, Math.PI * 2); ctx.fill();
  }
  // the number rides the back, outlined so it survives the contact sheet
  ctx.font = `700 ${10.0 * s}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 1.6 * s;
  ctx.strokeStyle = 'rgba(8,12,10,0.45)';
  ctx.strokeText(String(no), 0, -11.9 * s);
  ctx.fillStyle = opt.numberInk;
  ctx.fillText(String(no), 0, -11.9 * s);
  // the chibi head: a broad skin disc, ears at its rim, and a face
  const HY = -26.7, HR = 7.9;
  ctx.fillStyle = opt.skin;
  ctx.beginPath(); ctx.arc(-7.85 * s, (HY + 0.7) * s, 1.7 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(7.85 * s, (HY + 0.7) * s, 1.7 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, HY * s, HR * s, 0, Math.PI * 2); ctx.fill();
  // v1.23: the face's own two tones — a shade field on the light's
  // far side and a soft chin, so the face reads from SHADING at 512
  // the way the reference's does, not from drawn features alone
  ctx.save();
  ctx.beginPath(); ctx.arc(0, HY * s, HR * s, 0, Math.PI * 2); ctx.clip();
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = shadeOf(opt.skin, -0.16);
  ctx.fillRect(1.6 * s, (HY - HR) * s, HR * s, HR * 2 * s);
  ctx.globalAlpha = 0.30;
  ctx.beginPath(); ctx.ellipse(0, (HY + 5.6) * s, 4.4 * s, 2.7 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // the head's edge (v1.19): a lighter dark line; the hair cap covers its crown
  ctx.strokeStyle = 'rgba(8,12,10,0.28)';
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath(); ctx.arc(0, HY * s, HR * s, 0, Math.PI * 2); ctx.stroke();
  // the face (v1.22): eyes half again as large — the old ones fell to
  // a single pixel at 512 — brows and mouth drawn to the man's business
  const mood = voss ? 'stern' : celebrate ? 'grin' : keeper ? 'focus' : 'calm';
  ctx.fillStyle = '#171310';
  for (const sgn of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(sgn * 3.1 * s, (HY + 1.5) * s, 1.5 * s, 2.25 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(246,240,226,0.9)';
  for (const sgn of [-1, 1]) {
    ctx.beginPath(); ctx.arc(sgn * 3.1 * s + 0.5 * s, (HY + 0.8) * s, 0.55 * s, 0, Math.PI * 2); ctx.fill();
  }
  // v1.23: a soft nose point seated between the eyes and the mouth
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = shadeOf(opt.skin, -0.38);
  ctx.beginPath(); ctx.ellipse(0, (HY + 2.35) * s, 0.62 * s, 0.75 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  const hairCol = voss ? '#20242c' : opt.hair;
  ctx.strokeStyle = hairCol;
  ctx.lineWidth = 1.7 * s;
  ctx.beginPath();
  if (mood === 'stern') {
    // angled down toward the middle: she has read the shot already
    ctx.moveTo(-4.5 * s, (HY - 2.85) * s); ctx.lineTo(-1.6 * s, (HY - 2.05) * s);
    ctx.moveTo(1.6 * s, (HY - 2.05) * s); ctx.lineTo(4.5 * s, (HY - 2.85) * s);
  } else if (mood === 'grin') {
    ctx.moveTo(-4.4 * s, (HY - 2.8) * s); ctx.lineTo(-1.7 * s, (HY - 3.2) * s);
    ctx.moveTo(1.7 * s, (HY - 3.2) * s); ctx.lineTo(4.4 * s, (HY - 2.8) * s);
  } else if (mood === 'focus') {
    ctx.moveTo(-4.5 * s, (HY - 2.1) * s); ctx.lineTo(-1.6 * s, (HY - 2.0) * s);
    ctx.moveTo(1.6 * s, (HY - 2.0) * s); ctx.lineTo(4.5 * s, (HY - 2.1) * s);
  } else {
    ctx.moveTo(-4.3 * s, (HY - 2.2) * s); ctx.lineTo(-1.8 * s, (HY - 2.6) * s);
    ctx.moveTo(1.8 * s, (HY - 2.6) * s); ctx.lineTo(4.3 * s, (HY - 2.2) * s);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(23,19,16,0.85)';
  ctx.fillStyle = 'rgba(23,19,16,0.85)';
  if (mood === 'grin') {
    // an open grin: a dark half-disc with a cream tooth-line at its top
    ctx.beginPath(); ctx.arc(0, (HY + 2.9) * s, 2.6 * s, Math.PI * 0.05, Math.PI * 0.95); ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(0, (HY + 2.9) * s, 2.6 * s, Math.PI * 0.05, Math.PI * 0.95); ctx.closePath(); ctx.clip();
    ctx.fillStyle = 'rgba(246,240,226,0.95)';
    ctx.fillRect(-2.6 * s, (HY + 2.75) * s, 5.2 * s, 1.05 * s);
    ctx.restore();
  } else if (mood === 'calm') {
    ctx.lineWidth = 1.25 * s;
    ctx.beginPath(); ctx.arc(0, (HY + 3.0) * s, 2.2 * s, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  } else if (mood === 'stern') {
    // a frown seated low in the mouth's zone (a flat bar, and a
    // higher arc, both read as a moustache in v1.22's first captures)
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath(); ctx.arc(0, (HY + 6.6) * s, 2.2 * s, Math.PI * 1.22, Math.PI * 1.78); ctx.stroke();
  } else {
    // focus: a short flat line, lower and narrower than a mouth's width
    ctx.lineWidth = 1.25 * s;
    ctx.beginPath(); ctx.moveTo(-1.3 * s, (HY + 4.6) * s); ctx.lineTo(1.3 * s, (HY + 4.6) * s); ctx.stroke();
  }
  // hair: a flat cap clipped to the head, hairline at -30 so the face
  // below it is all face. v1.22: seven cuts, dealt by name (below)
  ctx.save();
  ctx.beginPath(); ctx.arc(0, HY * s, HR * s, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = hairCol;
  const hairStyle = voss ? 0 : (opt.hairStyle ?? 0);
  if (hairStyle === 1) {
    ctx.fillRect(-8 * s, -34.6 * s, 16 * s, 5.4 * s);
    ctx.fillRect(-8 * s, -30.2 * s, 1.9 * s, 6.7 * s);
    ctx.fillRect(6.1 * s, -30.2 * s, 1.9 * s, 6.7 * s);
  } else if (hairStyle === 3) {
    // the swept fringe: a cap whose front edge slants down one side
    ctx.beginPath();
    ctx.moveTo(-8 * s, -34.6 * s); ctx.lineTo(8 * s, -34.6 * s);
    ctx.lineTo(8 * s, -31.6 * s); ctx.lineTo(-8 * s, -29.0 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(-8 * s, -30.0 * s, 1.9 * s, 5.5 * s);
  } else if (hairStyle === 4) {
    // the buzz: a band a third the cap's depth, forehead all face
    ctx.fillRect(-8 * s, -34.6 * s, 16 * s, 2.7 * s);
  } else if (hairStyle === 5) {
    // the mop: the cap grown long, over both ears
    ctx.fillRect(-8 * s, -34.6 * s, 16 * s, 5.2 * s);
    ctx.fillRect(-8 * s, -30.4 * s, 2.1 * s, 9.5 * s);
    ctx.fillRect(5.9 * s, -30.4 * s, 2.1 * s, 9.5 * s);
  } else if (hairStyle === 6) {
    ctx.fillRect(-8 * s, -34.6 * s, 16 * s, 2.7 * s);
  } else {
    ctx.fillRect(-8 * s, -34.6 * s, 16 * s, 4.6 * s);
  }
  if (voss) {
    // her silver, worn as ONE streak: a diagonal slash through the
    // dark cap (a concentric arc read as a white cap)
    ctx.fillStyle = '#e8edf5';
    ctx.beginPath();
    ctx.moveTo(-6.8 * s, -32.6 * s); ctx.lineTo(-2.6 * s, -34.5 * s);
    ctx.lineTo(-1.2 * s, -30.1 * s); ctx.lineTo(-5.2 * s, -29.4 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (!voss && hairStyle === 2) {
    ctx.fillStyle = hairCol;
    for (const [x0, xt, x1] of [[-3.6, -1.8, 0], [-1.2, 0.6, 2.2], [1.6, 3.4, 4.6]]) {
      ctx.beginPath();
      ctx.moveTo(x0 * s, -33.6 * s); ctx.lineTo(xt * s, -36.8 * s); ctx.lineTo(x1 * s, -33.6 * s);
      ctx.closePath(); ctx.fill();
    }
  }
  if (!voss && hairStyle === 6) {
    // the mohawk's crest, kept inside the tuft's own envelope
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.moveTo(-1.7 * s, -33.6 * s); ctx.lineTo(-1.4 * s, -36.6 * s);
    ctx.lineTo(1.4 * s, -36.6 * s); ctx.lineTo(1.7 * s, -33.6 * s);
    ctx.closePath(); ctx.fill();
  }
  // the floodlights' sheen — but not on Voss's; her streak wears it alone
  if (!voss) {
    ctx.strokeStyle = 'rgba(255,238,196,0.35)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath(); ctx.arc(0, HY * s, 7.2 * s, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
  }

  // the dying light's rim (only the match passes rim; the portrait goes without)
  const rim = opt.rim ?? 0;
  if (rim > 0.02) {
    ctx.strokeStyle = `rgba(255,238,196,${(0.38 * rim).toFixed(3)})`;
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath(); ctx.arc(0, HY * s, 8.15 * s, Math.PI * 1.03, Math.PI * 1.50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7.95 * s, -19.8 * s); ctx.lineTo(-7.95 * s, -9.2 * s); ctx.stroke();
  }
  // a facing tick: a stud of light on the side he is turned to
  ctx.fillStyle = 'rgba(255,238,196,0.85)';
  ctx.beginPath(); ctx.arc(Math.cos(face ?? 0) * 8.8 * s, HY * s + Math.sin(face ?? 0) * 2.8 * s, 1.3 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// skinFor — every man his own skin, dealt by club and shirt number
const SKIN_BY_MAN = {
  '0:1': '#c6885a', '0:4': '#f2cfa4', '0:5': '#a06a3c', '0:8': '#75502c', '0:9': '#e8b98d',
  '1:1': '#dcab7c', '1:4': '#5f3d21', '1:5': '#d19d66', '1:8': '#8a5a34', '1:9': '#b57a48',
  '2:1': '#e6c39a', '2:4': '#8a5a34', '2:5': '#c6885a', '2:8': '#5f3d21', '2:9': '#f2cfa4',
  '3:1': '#a06a3c', '3:4': '#dcab7c', '3:5': '#75502c', '3:8': '#e8b98d', '3:9': '#b57a48',
  '4:1': '#6e4525', '4:4': '#d19d66', '4:5': '#f0d0a8', '4:8': '#96683e', '4:9': '#7c4f2a',
  '5:1': '#cfa06e', '5:4': '#5a3a20', '5:5': '#e2b184', '5:8': '#a5713f', '5:9': '#8f6238',
  '6:1': '#b57a48', '6:4': '#e8b98d', '6:5': '#6b4423', '6:8': '#d9a05f', '6:9': '#9c6b3d',
  '7:1': '#f2cfa4', '7:4': '#7a4e2a', '7:5': '#c6885a', '7:8': '#dcab7c', '7:9': '#5f3d21',
};
export function skinFor(club, no) { return SKIN_BY_MAN[`${club}:${no}`] ?? '#c6885a'; }
export const HAIRS = ['#191410', '#2e1d10', '#4a3220', '#0f0f12', '#5d4a2a'];

// hairStyleFor — seven cuts dealt by club and number the way the
// skins are (0 cap · 1 flat top · 2 tuft · 3 swept · 4 buzz · 5 mop ·
// 6 mohawk), each side's five all different. Mercer wears the mohawk.
const CUT_BY_MAN = {
  '0:1': 4, '0:4': 0, '0:5': 3, '0:8': 5, '0:9': 6,
  '1:1': 0, '1:4': 1, '1:5': 2, '1:8': 4, '1:9': 3,
  '2:1': 0, '2:4': 5, '2:5': 6, '2:8': 2, '2:9': 4,
  '3:1': 3, '3:4': 6, '3:5': 1, '3:8': 0, '3:9': 2,
  '4:1': 5, '4:4': 2, '4:5': 4, '4:8': 6, '4:9': 0,
  '5:1': 6, '5:4': 3, '5:5': 0, '5:8': 1, '5:9': 5,
  '6:1': 2, '6:4': 4, '6:5': 5, '6:8': 3, '6:9': 1,
  '7:1': 1, '7:4': 0, '7:5': 3, '7:8': 4, '7:9': 6,
};
export function hairStyleFor(club, no) { return CUT_BY_MAN[`${club}:${no}`] ?? 0; }
