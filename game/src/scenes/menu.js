// menu.js — the cover: a sheet of cream paper carrying the final —
// the stake, the light, three numbered mechanics, the clubs, Voss,
// the modes.

import { INK, TEAMS } from '../engine/config.js';
import { text, wrapText, drawShield } from '../art/primitives.js';
import { drawLightBoard } from './matchHud.js';
import { drawPlayerFigure, skinFor } from '../art/figures.js';

export const STAKE = 'WIN THE ROOFTOP FINAL BEFORE THE LAST FERRY SAILS — ITS ENGINES POWER THE FLOODLIGHTS, AND WHEN IT LEAVES AT FULL TIME, THE LIGHTS GO OUT.';
export const VOSS_LINE = 'SHE NEVER MOVES FIRST.';

// coverCard — v1.14: a card that stands on the cover's cream page:
// a paler sheet than the page itself, bound in navy, with a soft
// shadow the page can hold. The match screens keep their paper();
// the cover's cards are their own paper, one shade lighter.
function coverCard(ctx, x, y, w, h, opt = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(21,44,78,0.20)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#fffdf6';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = opt.frame ?? INK.tealDeep;
  ctx.lineWidth = opt.frameW ?? 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
}

// ribbon — v1.14: the red sash across the title's corner, the way the
// reference final ribbons its cup night. Our words on it, our red.
function ribbon(ctx, cx, cy, label) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.10);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = INK.danger;
  ctx.beginPath(); ctx.roundRect(-118, -19, 236, 38, 6); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  text(ctx, label, 0, 7, { size: 15, weight: 700, align: 'center', color: INK.cream });
  ctx.restore();
}

// mechCard — one numbered mechanic card on the cover: a square number
// box (navy, red, navy — the reference cover's rhythm), the
// mechanic's name, its diagram in a band of its own, and what it
// costs or promises in plain words under the band
function mechCard(ctx, x, y, w, no, title, lines, diagram) {
  coverCard(ctx, x, y, w, 172);
  ctx.fillStyle = no === 2 ? INK.danger : INK.tealDeep;
  ctx.beginPath(); ctx.roundRect(x + 16, y + 16, 36, 36, 7); ctx.fill();
  text(ctx, `${no}`, x + 34, y + 41, { size: 19, weight: 700, align: 'center', color: INK.cream });
  text(ctx, title, x + 64, y + 41, { size: 16, weight: 700 });
  ctx.fillStyle = INK.creamCard;
  ctx.beginPath(); ctx.roundRect(x + 16, y + 58, w - 32, 48, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(21,44,78,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x + 16, y + 58, w - 32, 48, 8); ctx.stroke();
  diagram(ctx, x + w / 2 - 27, y + 62);
  lines.forEach((ln, i) => text(ctx, ln, x + 18, y + 128 + i * 17, { size: 11.5 }));
}

// drawMenu — the front door: the stake, the light, the woman to beat.
// v1.12: rebuilt in the reference final's banner manner. v1.13: the
// cover took the reference cover's whole structure. v1.14 (Cio's
// order, 8 Dec 08:45 — "Buat seperti ini" over the reference cover
// itself): the cover becomes what the reference's cover is — a page
// of light cream paper. Navy display type stands on the paper, a red
// ribbon crosses the title's corner, the facts run in a thin strip
// at the very top and the keys on a navy bar at the foot; the night
// scene no longer shows through, because the page IS the cover.
// Every element the earlier covers carried is still on it — the
// stake in full, the LIGHT LEFT board, the three numbered mechanics,
// the two club cards, Voss, the modes, the wind and the lessons.
export function drawMenu(ctx, ui, view) {
  const { match, windLabel, time } = view;
  // the page itself: cream paper, edge to edge
  ctx.fillStyle = INK.cream;
  ctx.fillRect(0, 0, 1280, 800);
  // the top strip: the final's facts, small navy caps on the paper
  // over a hairline rule
  text(ctx, '★ THE LAST FERRY FINAL', 36, 22, { size: 11.5, weight: 700, color: INK.tealDeep });
  text(ctx, '5v5 SQUADS · TWO 45-SECOND HALVES · 3 TACTIC CARDS · A WIND THAT BENDS EVERY PASS', 1244, 22, { size: 11.5, weight: 700, align: 'right', color: INK.tealDeep });
  ctx.strokeStyle = INK.tealDeep;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(36, 32); ctx.lineTo(1244, 32); ctx.stroke();
  // the title: navy display on the paper, and the red ribbon of the
  // cup night across its corner
  text(ctx, 'HARBOUR LIGHTS', 640, 128, { size: 96, weight: 700, align: 'center', color: INK.tealDeep });
  ribbon(ctx, 1006, 58, 'ROOFTOP CUP FINAL');
  text(ctx, '5v5 ROOFTOP FUTSAL — THE LAST FERRY FINAL', 640, 158, { size: 15.5, weight: 700, align: 'center', color: '#8a6414' });
  wrapText(ctx, STAKE, 640, 184, 1060, 21, { size: 15, weight: 700, align: 'center', color: INK.tealDeep });
  drawLightBoard(ctx, match, 640, 224, 560);
  // the three mechanics, numbered, each with its own small diagram
  mechCard(ctx, 36, 296, 389, 1, 'LIGHT LEFT IS THE CLOCK',
    ['The last ferry\u2019s engines power the', 'floodlights. The bar drains with the', '90:00 — empty bar, dark roof.'],
    (c, dx, dy) => {   // a lamp over a draining bar
      c.strokeStyle = INK.tealDeep; c.lineWidth = 2;
      c.beginPath(); c.moveTo(dx + 26, dy + 6); c.lineTo(dx + 26, dy + 16); c.stroke();
      c.fillStyle = INK.gold;
      c.beginPath(); c.arc(dx + 26, dy + 22, 6, 0, Math.PI * 2); c.fill();
      c.strokeStyle = INK.tealDeep;
      c.beginPath(); c.roundRect(dx + 2, dy + 36, 48, 8, 4); c.stroke();
      c.fillStyle = INK.danger;
      c.beginPath(); c.roundRect(dx + 4, dy + 38, 14, 4, 2); c.fill();
    });
  mechCard(ctx, 445, 296, 389, 2, 'LOB THE KEEPER',
    ['Voss catches everything below z 2.2,', 'and reads a shot 0.22s early. The lob', 'climbs to z 3.4 — over her, or not at all.'],
    (c, dx, dy) => {   // the arc over a keeper, a goal behind her
      c.strokeStyle = INK.tealDeep; c.lineWidth = 2;
      c.beginPath(); c.moveTo(dx + 44, dy + 4); c.lineTo(dx + 44, dy + 34); c.stroke();
      c.beginPath(); c.moveTo(dx + 44, dy + 4); c.lineTo(dx + 54, dy + 4); c.stroke();
      c.strokeStyle = INK.danger; c.setLineDash([3, 3]);
      c.beginPath(); c.moveTo(dx + 2, dy + 34); c.quadraticCurveTo(dx + 22, dy - 4, dx + 46, dy + 12); c.stroke();
      c.setLineDash([]);
      c.fillStyle = INK.gold;
      c.beginPath(); c.arc(dx + 2, dy + 34, 3, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6a48a0';
      c.beginPath(); c.arc(dx + 38, dy + 30, 4.5, 0, Math.PI * 2); c.fill();
    });
  mechCard(ctx, 855, 296, 389, 3, 'TACTICS, PRICED IN LEGS',
    ['Three half-time cards, real numbers:', 'press +40%, hold shape +15 stamina,', 'all-out throws the shape 9 forward.'],
    (c, dx, dy) => {   // three chips, the middle one played
      ['P', 'H', 'A'].forEach((ch, i) => {
        c.fillStyle = i === 1 ? INK.danger : INK.creamCard;
        c.strokeStyle = INK.tealDeep; c.lineWidth = 1.6;
        c.beginPath(); c.roundRect(dx + i * 18, dy + 8 + (i === 1 ? 6 : 0), 16, 22, 3); c.fill(); c.stroke();
        text(c, ch, dx + i * 18 + 8, dy + 24 + (i === 1 ? 6 : 0), { size: 10, weight: 700, align: 'center', color: i === 1 ? INK.cream : INK.brownInk });
      });
    });
  // the bottom row: three labelled columns on the paper — your
  // club, the one to beat, and the way in — the way the reference
  // cover labels its choices
  text(ctx, 'CHOOSE YOUR CLUB', 36, 488, { size: 12, weight: 700, color: INK.tealDeep });
  text(ctx, 'THE ONE TO BEAT', 616, 488, { size: 12, weight: 700, color: INK.tealDeep });
  text(ctx, 'MATCH MODE', 936, 488, { size: 12, weight: 700, color: INK.tealDeep });
  // the two sides, as club cards — yours carries the gold frame
  for (const [t, cx, tag, tagColor, note1, note2] of [
    [0, 36, '★ YOUR SIDE — SELECTED', '#8a6414', 'HALE · LIND · VANN · TANNEN · MERCER', 'No.9 MERCER LEADS THE LINE'],
    [1, 324, 'THE OPPOSITION', INK.tealDeep, 'BAAS · IJZER · DEKKER · MURREN', 'No.9 MURREN LEADS THE LINE — VOSS IN GOAL'],
  ]) {
    coverCard(ctx, cx, 504, 272, 144, t === 0 ? { frame: INK.gold, frameW: 3.5 } : {});
    drawShield(ctx, cx + 16, 520, 40, 52, t === 0 ? INK.gold : TEAMS[1].shirt, t === 0 ? 'K' : 'D', t === 0 ? INK.tealDeep : INK.cream);
    text(ctx, TEAMS[t].name, cx + 68, 542, { size: 17, weight: 700 });
    text(ctx, tag, cx + 68, 564, { size: 10.5, weight: 700, color: tagColor });
    text(ctx, note1, cx + 16, 606, { size: 10.5, weight: 700, color: INK.tealDeep });
    text(ctx, note2, cx + 16, 624, { size: 10.5, weight: 700, color: INK.tealDeep });
  }
  // the one to beat, as a card of her own beside the clubs
  coverCard(ctx, 616, 504, 300, 144);
  drawPlayerFigure(ctx, 660, 632, 1.3, {
    shirt: TEAMS[1].keeperShirt, shorts: TEAMS[1].shorts, trim: TEAMS[1].trim, no: 1,
    keeper: true, voss: true, captain: true, face: -Math.PI / 2, runPhase: 0,
    dive: 0, celebrate: false, time, skin: skinFor(1, 1), hair: '#20242c', numberInk: '#f6f0e2',
  });
  text(ctx, 'MAREN VOSS', 700, 544, { size: 16.5, weight: 700 });
  text(ctx, 'DOCKSIDE CAPTAIN & KEEPER', 700, 564, { size: 9.5, weight: 700, color: INK.tealDeep });
  text(ctx, `“${VOSS_LINE}”`, 700, 590, { size: 12.5, weight: 700 });
  text(ctx, 'Catches anything below z 2.2 —', 700, 610, { size: 10 });
  text(ctx, 'and reads a shot 0.22s early.', 700, 626, { size: 10 });
  // the way in: the red action first, the demo under it, and the
  // standing orders of the night beneath both
  ui.button(ctx, 'play', 936, 504, 308, 56, 'PLAY THE FINAL', { primary: true, size: 19 });
  ui.button(ctx, 'demo', 936, 568, 308, 42, 'WATCH A DEMO', { size: 14.5 });
  text(ctx, 'YOU PLAY GOLD. SHAPE A MOVE PAST VOSS', 1090, 634, { size: 10, weight: 700, align: 'center', color: INK.tealDeep });
  text(ctx, 'AND THE ROOF IS YOURS.', 1090, 650, { size: 10, weight: 700, align: 'center', color: INK.tealDeep });
  // the shape strip: the final's scale on the left, the night's two
  // remaining choices — the wind and the lessons — as small buttons
  coverCard(ctx, 36, 660, 1208, 36);
  text(ctx, 'THE SHAPE OF THE FINAL — 5v5 · TWO 45-SECOND HALVES · LIGHT LEFT IS THE CLOCK · FULL SIDES ON THE TEAM SHEET', 56, 684, { size: 12.5, weight: 700 });
  ui.button(ctx, 'wind', 876, 665, 228, 26, `WIND: ${windLabel.toUpperCase()} — CHANGE`, { size: 10 });
  ui.button(ctx, 'howto', 1112, 665, 116, 26, 'HOW TO PLAY', { size: 10 });
  // the foot of the page: a navy bar carrying the keys, the way the
  // reference cover footnotes its controls
  ctx.fillStyle = INK.tealDeep;
  ctx.fillRect(0, 708, 1280, 92);
  ctx.fillStyle = INK.gold;
  ctx.fillRect(0, 708, 1280, 2);
  text(ctx, 'KEYS: WASD MOVE · J PASS · K THROUGH · HOLD L SHOOT · I LOB · SHIFT SPRINT', 640, 748, { size: 12.5, weight: 700, align: 'center', color: INK.cream });
  text(ctx, 'ON IPAD: LEFT STICK TO MOVE, BUTTONS TO PASS, SHOOT AND LOB', 640, 772, { size: 11, align: 'center', color: 'rgba(246,240,226,0.8)' });
}

// drawLineup — the team sheets, read before kick-off
