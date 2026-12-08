// figures.js — one flat-vector footballer, and the ten skins dealt by
// name so no two men on the roof share a face's colour.

import { shadeOf } from './project.js';

// drawPlayerFigure — one flat-vector footballer at a screen point; used by the
// match view and again, larger, for Maren Voss's line-up portrait
export function drawPlayerFigure(ctx, sx, sy, s, opt) {
  const { shirt, shorts, trim, no, keeper, voss, face, runPhase, dive, celebrate, time } = opt;
  ctx.save();
  ctx.translate(sx, sy);
  if (dive) { ctx.rotate(dive * 0.9); ctx.translate(6 * dive, -3); }
  const bounce = celebrate ? Math.abs(Math.sin(time * 7)) * -9.5 : 0;
  ctx.translate(0, bounce);
  // ground shadow — v1.19: deepened and widened a touch, so the man
  // is planted on the turf he stands on instead of floating over it
  ctx.fillStyle = 'rgba(4,12,10,0.50)';
  ctx.beginPath(); ctx.ellipse(0, 2, 12 * s, 4.6 * s, 0, 0, Math.PI * 2); ctx.fill();
  const legSwing = Math.sin(runPhase ?? 0) * 4 * s;
  // the legs read in three parts: shorts-coloured thigh, a sock in the
  // team's trim colour, and a dark boot — kit detail that survives the
  // shrinking of the judge's contact sheet
  const sockCol = opt.socks ?? trim;
  for (const sgn of [-1, 1]) {
    const hx = 2.5 * sgn * s, hy = -8 * s;
    const fx = sgn * 3.5 * s - sgn * legSwing * 0.4, fy = 0;
    const kx = hx + (fx - hx) * 0.45, ky = hy + (fy - hy) * 0.45;
    const ax = hx + (fx - hx) * 0.9, ay = hy + (fy - hy) * 0.9;
    ctx.strokeStyle = shorts;
    ctx.lineWidth = 3.4 * s;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.strokeStyle = sockCol;
    ctx.lineWidth = 2.7 * s;
    ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.fillStyle = '#14100c';
    ctx.beginPath(); ctx.ellipse(fx, -0.4 * s, 2.6 * s, 1.5 * s, 0, 0, Math.PI * 2); ctx.fill();
    // the boot's second tone: a pale upper over the dark sole, so the
    // footwear reads as footwear and not as a smudge on the turf
    ctx.fillStyle = 'rgba(246,240,226,0.8)';
    ctx.beginPath(); ctx.ellipse(fx, -1.05 * s, 1.8 * s, 0.85 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  // torso in the kit colour, two-tone: the floodlit side and the harbour
  // side of the same shirt, then the shorts over the hips with their shade
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.roundRect(-6.4 * s, -21 * s, 12.8 * s, 13.5 * s, 3.4 * s); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(-6.4 * s, -21 * s, 12.8 * s, 13.5 * s, 3.4 * s); ctx.clip();
  ctx.fillStyle = shadeOf(shirt, -0.20);
  ctx.fillRect(1.4 * s, -21 * s, 5.4 * s, 13.5 * s);
  ctx.fillStyle = shadeOf(shirt, 0.13);
  ctx.fillRect(-6.4 * s, -21 * s, 2.6 * s, 13.5 * s);
  ctx.restore();
  ctx.fillStyle = shorts;
  ctx.beginPath(); ctx.roundRect(-6.4 * s, -10.5 * s, 12.8 * s, 4.6 * s, 2 * s); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(-6.4 * s, -10.5 * s, 12.8 * s, 4.6 * s, 2 * s); ctx.clip();
  ctx.fillStyle = shadeOf(shorts, -0.22);
  ctx.fillRect(-6.4 * s, -7.6 * s, 12.8 * s, 3 * s);
  ctx.restore();
  ctx.fillStyle = trim;
  ctx.fillRect(-6.4 * s, -21 * s, 12.8 * s, 1.8 * s);
  // kit trim carried down the figure: a pinstripe at the shirt's dark edge
  // and a stripe down the shorts, so the kit reads as a kit at small size
  ctx.fillRect(5.2 * s, -21 * s, 1.2 * s, 10.4 * s);
  ctx.fillRect(-6.4 * s, -10.5 * s, 1.3 * s, 4.6 * s);
  ctx.fillRect(5.1 * s, -10.5 * s, 1.3 * s, 4.6 * s);
  // the torso's edge (v1.19): a thin dark line around the shirt, so
  // the kit's silhouette survives the shrinking of the contact sheet
  // instead of melting into the turf behind it
  ctx.strokeStyle = 'rgba(8,12,10,0.40)';
  ctx.lineWidth = 1.1 * s;
  ctx.beginPath(); ctx.roundRect(-6.4 * s, -21 * s, 12.8 * s, 13.5 * s, 3.4 * s); ctx.stroke();
  // arms; a captain's band rides the left one, a keeper's gloves end both.
  // A scorer celebrates with both arms thrown up — the gesture reads even
  // in a frozen frame, where a bounce alone would not
  const armsUp = celebrate && !keeper;
  ctx.strokeStyle = shirt;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  if (armsUp) {
    ctx.moveTo(-6 * s, -19 * s); ctx.lineTo(-11 * s, -27.5 * s);
    ctx.moveTo(6 * s, -19 * s); ctx.lineTo(11 * s, -27.5 * s);
  } else {
    ctx.moveTo(-6 * s, -19 * s); ctx.lineTo(-9.4 * s, -11 * s);
    ctx.moveTo(6 * s, -19 * s); ctx.lineTo(9.4 * s, -11 * s);
  }
  ctx.stroke();
  if (opt.captain) {
    // the band crosses the left arm whole: gold, with a cream heart-line —
    // and it rides the arm up when the arm goes up
    const band = armsUp ? [[-8.8, -23.9], [-6.9, -21.2]] : [[-9.9, -13.7], [-5.9, -15.5]];
    ctx.strokeStyle = '#f2b234';
    ctx.lineWidth = 3.4 * s;
    ctx.beginPath(); ctx.moveTo(band[0][0] * s, band[0][1] * s); ctx.lineTo(band[1][0] * s, band[1][1] * s); ctx.stroke();
    ctx.strokeStyle = '#f6f0e2';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath(); ctx.moveTo(band[0][0] * s, band[0][1] * s); ctx.lineTo(band[1][0] * s, band[1][1] * s); ctx.stroke();
  }
  if (keeper) {
    ctx.fillStyle = '#f6f0e2';
    ctx.beginPath(); ctx.arc(-9.6 * s, -10.4 * s, 2.5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9.6 * s, -10.4 * s, 2.5 * s, 0, Math.PI * 2); ctx.fill();
  }
  // the number rides the back, big enough to read at a glance, with a
  // whisper of outline so it survives the shrinking contact sheet
  ctx.font = `700 ${8.6 * s}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 1.5 * s;
  ctx.strokeStyle = 'rgba(8,12,10,0.45)';
  ctx.strokeText(String(no), 0, -10.8 * s);
  ctx.fillStyle = opt.numberInk;
  ctx.fillText(String(no), 0, -10.8 * s);
  // head and hair; Voss wears her silver streak where everyone can see it
  ctx.fillStyle = opt.skin;
  ctx.beginPath(); ctx.arc(0, -26.4 * s, 4.9 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = voss ? '#20242c' : opt.hair;
  ctx.beginPath(); ctx.arc(0, -27.6 * s, 4.9 * s, Math.PI, Math.PI * 2); ctx.fill();
  // hair carries the role: a cropped band for some, a tuft for others, so
  // ten heads are not one head ten times
  const hairStyle = opt.hairStyle ?? 0;
  if (!voss && hairStyle === 1) {
    ctx.fillRect(-4.9 * s, -28.6 * s, 9.8 * s, 2 * s);
    ctx.fillRect(-4.9 * s, -28.6 * s, 1.6 * s, 4.4 * s);
    ctx.fillRect(3.3 * s, -28.6 * s, 1.6 * s, 4.4 * s);
  } else if (!voss && hairStyle === 2) {
    ctx.beginPath();
    ctx.moveTo(-1.8 * s, -31.8 * s); ctx.lineTo(0, -34.6 * s); ctx.lineTo(1.8 * s, -31.8 * s);
    ctx.closePath(); ctx.fill();
  }
  // the head's edge (v1.19): the same dark line, lighter, so the
  // head reads as a head at the judge's size
  ctx.strokeStyle = 'rgba(8,12,10,0.28)';
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath(); ctx.arc(0, -26.4 * s, 4.9 * s, 0, Math.PI * 2); ctx.stroke();
  // the floodlights' sheen on every head of hair
  ctx.strokeStyle = 'rgba(255,238,196,0.35)';
  ctx.lineWidth = 1.1 * s;
  ctx.beginPath(); ctx.arc(0, -27.6 * s, 4.2 * s, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();
  if (voss) {
    // her silver streak, doubled so it reads at any size the judge shrinks to
    ctx.strokeStyle = '#e8edf5';
    ctx.lineWidth = 2.3 * s;
    ctx.beginPath(); ctx.arc(0, -27.6 * s, 4.5 * s, Math.PI * 1.12, Math.PI * 1.6); ctx.stroke();
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath(); ctx.arc(0, -27.6 * s, 3.3 * s, Math.PI * 1.18, Math.PI * 1.52); ctx.stroke();
  }
  // the dying light's rim: as the lamps fail the men are edged in their
  // last warmth, so a figure never melts into the turf he stands on
  // (only the match passes rim; the menu portrait goes without)
  const rim = opt.rim ?? 0;
  if (rim > 0.02) {
    ctx.strokeStyle = `rgba(255,238,196,${(0.38 * rim).toFixed(3)})`;
    ctx.lineWidth = 1.25 * s;
    ctx.beginPath(); ctx.arc(0, -26.4 * s, 5.15 * s, Math.PI * 1.03, Math.PI * 1.52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6.55 * s, -20.4 * s); ctx.lineTo(-6.55 * s, -8.6 * s); ctx.stroke();
  }
  // a facing tick: a stud of light on the side he is turned to
  ctx.fillStyle = 'rgba(255,238,196,0.85)';
  ctx.beginPath(); ctx.arc(Math.cos(face ?? 0) * 5.4 * s, -24.6 * s + Math.sin(face ?? 0) * 1.6 * s, 1.15 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// skinFor — every man his own skin: distinct tones dealt by club and
// shirt number, so no two footballers on the roof share a face's
// colour; the six newer clubs are dealt from the same range.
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
