// menu.js — the cover: a sheet of cream paper floating over the
// living scene, carrying the final — the stake, the light, three
// numbered mechanics, the eight clubs, the cup path, Voss, the modes.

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

// chipInBand — a small navy chip inside a card's diagram band,
// carrying the card's one honest number
function chipInBand(ctx, x, y, label) {
  ctx.font = '700 8.5px Georgia, serif';
  const w = ctx.measureText(label).width + 12;
  ctx.fillStyle = INK.tealDeep;
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 4); ctx.fill();
  text(ctx, label, x + w / 2, y + 9.5, { size: 8.5, weight: 700, align: 'center', color: INK.cream });
  return w;
}

// mechCard — one numbered mechanic card on the cover: a square number
// box (navy, red, navy — the reference cover's rhythm), the
// mechanic's name, its diagram in a band of its own — numbered nodes
// and a quantified chip inside the diagram itself — and what it
// costs or promises in plain words under the band
function mechCard(ctx, x, y, w, h, no, title, lines, diagram) {
  coverCard(ctx, x, y, w, h);
  ctx.fillStyle = no === 2 ? INK.danger : INK.tealDeep;
  ctx.beginPath(); ctx.roundRect(x + 16, y + 14, 36, 36, 7); ctx.fill();
  text(ctx, `${no}`, x + 34, y + 39, { size: 19, weight: 700, align: 'center', color: INK.cream });
  text(ctx, title, x + 64, y + 39, { size: 16, weight: 700 });
  ctx.fillStyle = INK.creamCard;
  ctx.beginPath(); ctx.roundRect(x + 16, y + 56, w - 32, 46, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(21,44,78,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x + 16, y + 56, w - 32, 46, 8); ctx.stroke();
  diagram(ctx, x + 16, y + 56, w - 32, 46);
  lines.forEach((ln, i) => text(ctx, ln, x + 18, y + 118 + i * 15, { size: 11 }));
}

// drawMenu — the front door: the stake, the light, the woman to beat.
// v1.12–v1.14 built the cover as a page of cream paper, edge to edge.
// v1.16 (the PEL-62 audit's five points, on Cio's orders): the page
// becomes a PANEL floating over the living scene — main.js draws the
// tableau's match first, and the panel insets 36px on every side with
// its shadow on the night, so the frame's edges are the game itself.
// A navy motto banner runs inside the panel's head, the two finalists'
// shields flank the title, the italic line under it names the working
// mechanic (the pass, the triangle, the bend) before the stake names
// the clock, and every card's diagram carries its numbered nodes and
// its quantified chip inside the diagram. The clubs are eight now,
// dealt in a grid; the cup path runs along the panel's foot; the keys
// ride on dark glass over the scene below the panel. Everything the
// earlier covers carried is still here — the stake in full, the LIGHT
// LEFT board, the numbered mechanics, Voss, the modes, the wind.
export function drawMenu(ctx, ui, view) {
  const { match, windLabel, time } = view;
  const selectedClub = view.selectedClub ?? 0;
  // the panel: cream paper floating on the living scene
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = INK.cream;
  ctx.beginPath(); ctx.roundRect(36, 28, 1208, 668, 14); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK.tealBind;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(36, 28, 1208, 668, 14); ctx.stroke();
  // the motto banner: a navy strip inside the panel's head, carrying
  // the ground, its year, and the two mottos of the final
  ctx.fillStyle = INK.tealDeep;
  ctx.beginPath(); ctx.roundRect(60, 50, 1160, 30, 7); ctx.fill();
  text(ctx, 'KESTREL GOLD — KINGS OF THE LAST LIGHT ★ HARBOUR LIGHTS · THE ROOFTOP FINAL ★ KESTREL ROOF · EST. 1962 ★ DOCKSIDE RED — THE TIDE NEVER WAITS', 640, 69, { size: 12, weight: 700, align: 'center', color: INK.cream });
  // the facts strip under the banner, small navy caps over a hairline
  text(ctx, '★ THE LAST FERRY FINAL', 60, 100, { size: 11.5, weight: 700, color: INK.tealDeep });
  text(ctx, '8 CLUBS · A 3-ROUND CUP · 5v5 · TWO 45-SECOND HALVES · 3 TACTIC CARDS', 1220, 100, { size: 11.5, weight: 700, align: 'right', color: INK.tealDeep });
  ctx.strokeStyle = INK.tealDeep;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(60, 108); ctx.lineTo(1220, 108); ctx.stroke();
  // the title, flanked by the finalists' shields, the red ribbon of
  // the cup night across its corner
  drawShield(ctx, 190, 112, 52, 66, TEAMS[0].shirt, TEAMS[0].letter, TEAMS[0].ink);
  drawShield(ctx, 1038, 112, 52, 66, TEAMS[1].shirt, TEAMS[1].letter, TEAMS[1].ink);
  text(ctx, 'HARBOUR LIGHTS', 640, 172, { size: 82, weight: 700, align: 'center', color: INK.tealDeep });
  ribbon(ctx, 1012, 100, 'ROOFTOP CUP FINAL');
  // the italic line names the working mechanic; the stake under it
  // names the clock — the verb first, the price second
  text(ctx, 'Every gust bends the pass — chain three passes into the golden triangle, and the next strike rides the wind ×2.2 past the keeper who never moves first.', 640, 200, { size: 14.5, weight: 700, style: 'italic', align: 'center', color: '#8a6414' });
  wrapText(ctx, STAKE, 640, 226, 1060, 20, { size: 14.5, weight: 700, align: 'center', color: INK.tealDeep });
  drawLightBoard(ctx, match, 640, 254, 560);
  // the standing orders, left of the board; the wind and the lessons, right
  text(ctx, 'YOU PLAY THE CLUB YOU PICK.', 60, 272, { size: 10.5, weight: 700, color: INK.tealDeep });
  text(ctx, 'A DRAWN TIE IS REPLAYED —', 60, 288, { size: 10.5, weight: 700, color: INK.tealDeep });
  text(ctx, 'EVERY TIE MUST BE WON.', 60, 304, { size: 10.5, weight: 700, color: INK.tealDeep });
  ui.button(ctx, 'wind', 944, 258, 252, 26, `WIND: ${windLabel.toUpperCase()} — CHANGE`, { size: 10 });
  ui.button(ctx, 'howto', 944, 290, 252, 26, 'HOW TO PLAY', { size: 10 });
  // the three mechanics, numbered, each with its diagram
  mechCard(ctx, 60, 326, 373, 162, 1, 'LIGHT LEFT IS THE CLOCK',
    ['The last ferry\u2019s engines power the lights.', 'The night in three nodes: 1 kick-off,', '2 half time, 3 the whistle — then dark.'],
    (c, bx, by, bw, bh) => {   // the night as three numbered nodes on a draining line
      void bh;
      c.strokeStyle = INK.gold; c.lineWidth = 2; c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(bx + 30, by + 14); c.lineTo(bx + bw - 96, by + 14); c.stroke(); c.setLineDash([]);
      [0, 1, 2].forEach((i) => {
        const nx = bx + 30 + i * ((bw - 126) / 2);
        c.beginPath(); c.arc(nx, by + 14, 8.5, 0, Math.PI * 2); c.fillStyle = INK.gold; c.fill();
        text(c, `${i + 1}`, nx, by + 17.5, { size: 10, weight: 700, align: 'center', color: INK.tealDeep });
      });
      c.strokeStyle = INK.tealDeep; c.lineWidth = 1.6;
      c.beginPath(); c.roundRect(bx + bw - 74, by + 8, 56, 11, 5); c.stroke();
      c.fillStyle = INK.danger;
      c.beginPath(); c.roundRect(bx + bw - 72, by + 10, 16, 7, 3); c.fill();
      chipInBand(c, bx + bw / 2 - 56, by + 29, 'LIGHT 1.00 → 0.25');
    });
  mechCard(ctx, 453, 326, 373, 162, 2, 'THE GOLDEN TRIANGLE',
    ['Three passes from three men light it;', 'the next strike bends ×2.2 with the wind.', 'The lob still climbs z 3.4 > her 2.2.'],
    (c, bx, by, bw, bh) => {   // three nodes, a closed triangle, and the bend leaving it
      void bw; void bh;
      const n1 = [bx + 62, by + 32], n2 = [bx + 138, by + 9], n3 = [bx + 205, by + 29];
      c.strokeStyle = INK.gold; c.lineWidth = 2; c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(...n1); c.lineTo(...n2); c.lineTo(...n3); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(...n3); c.quadraticCurveTo(bx + 262, by + 2, bx + 308, by + 16); c.stroke(); c.setLineDash([]);
      c.fillStyle = INK.gold;
      c.beginPath(); c.moveTo(bx + 308, by + 16); c.lineTo(bx + 296, by + 12); c.lineTo(bx + 300, by + 22); c.closePath(); c.fill();
      [n1, n2, n3].forEach(([nx, ny], i) => {
        c.beginPath(); c.arc(nx, ny, 8.5, 0, Math.PI * 2); c.fillStyle = INK.gold; c.fill();
        text(c, `${i + 1}`, nx, ny + 3.5, { size: 10, weight: 700, align: 'center', color: INK.tealDeep });
      });
      chipInBand(c, bx + 8, by + 29, 'BEND ×2.2');
    });
  mechCard(ctx, 846, 326, 373, 162, 3, 'TACTICS, PRICED IN LEGS',
    ['Three half-time cards, real numbers:', 'press +40%, hold shape +15 stamina,', 'all-out throws the shape 9 forward.'],
    (c, bx, by, bw, bh) => {   // three chips, the middle one played
      void bh;
      ['P', 'H', 'A'].forEach((ch, i) => {
        const cx0 = bx + bw / 2 - 27 + i * 18;
        c.fillStyle = i === 1 ? INK.danger : INK.creamCard;
        c.strokeStyle = INK.tealDeep; c.lineWidth = 1.6;
        c.beginPath(); c.roundRect(cx0, by + 6 + (i === 1 ? 6 : 0), 16, 22, 3); c.fill(); c.stroke();
        text(c, ch, cx0 + 8, by + 22 + (i === 1 ? 6 : 0), { size: 10, weight: 700, align: 'center', color: i === 1 ? INK.cream : INK.brownInk });
      });
      chipInBand(c, bx + bw / 2 - 52, by + 29, 'PRESS · HOLD · ALL-OUT');
    });
  // the eight clubs, dealt four by two — the picked one framed in gold
  text(ctx, 'CHOOSE YOUR CLUB — THE CUP RUNS QUARTER-FINAL · SEMI-FINAL · THE FINAL', 60, 512, { size: 12, weight: 700, color: INK.tealDeep });
  TEAMS.forEach((club, i) => {
    const cx = 60 + (i % 4) * 192, cy = 524 + Math.floor(i / 4) * 62;
    const picked = i === selectedClub;
    coverCard(ctx, cx, cy, 182, 52, picked ? { frame: INK.gold, frameW: 3.5 } : {});
    drawShield(ctx, cx + 10, cy + 9, 26, 34, club.shirt, club.letter, club.ink);
    text(ctx, club.name, cx + 46, cy + 23, { size: 12, weight: 700 });
    text(ctx, picked ? `★ SELECTED · ${club.names[0].split(' ').pop()} IN GOAL` : `${club.names[0].split(' ').pop()} IN GOAL`, cx + 46, cy + 40, { size: 8.5, weight: 700, color: picked ? '#8a6414' : INK.tealDeep });
    ui.buttons.push({ id: `club-${i}`, x: cx, y: cy, w: 182, h: 52 });
  });
  // the one to beat, as a card of her own beside the grid — or, when
  // Dockside is the picked club, the player's own last line
  coverCard(ctx, 828, 524, 392, 52);
  drawPlayerFigure(ctx, 862, 568, 0.62, {
    shirt: TEAMS[1].keeperShirt, shorts: TEAMS[1].shorts, trim: TEAMS[1].trim, no: 1,
    keeper: true, voss: true, captain: true, face: -Math.PI / 2, runPhase: 0,
    dive: 0, celebrate: false, time, skin: skinFor(1, 1), hair: '#20242c', numberInk: '#f6f0e2',
  });
  text(ctx, selectedClub === 1 ? 'YOUR CAPTAIN & KEEPER' : 'THE ONE TO BEAT', 892, 544, { size: 10, weight: 700, color: INK.tealDeep });
  text(ctx, 'MAREN VOSS', 892, 562, { size: 14.5, weight: 700 });
  text(ctx, `\u201c${VOSS_LINE}\u201d`, 1006, 562, { size: 9.5, weight: 700, color: INK.tealDeep });
  // the way in: the cup first, the demo beside it
  ui.button(ctx, 'play', 828, 586, 190, 52, 'PLAY THE CUP', { primary: true, size: 16 });
  ui.button(ctx, 'demo', 1030, 586, 190, 52, 'WATCH A DEMO', { size: 13.5 });
  // the cup path along the panel's foot: this club's road to the roof
  const tiles = view.cupTiles ?? [];
  tiles.forEach((tile, i) => {
    const tx = 60 + i * 393;
    coverCard(ctx, tx, 650, 373, 36);
    text(ctx, tile.top, tx + 14, 673, { size: 11.5, weight: 700, color: INK.tealDeep });
    text(ctx, tile.sub, tx + 359, 673, { size: 11, weight: 700, align: 'right' });
  });
  // the keys ride on dark glass over the scene below the panel
  ctx.fillStyle = 'rgba(4,9,18,0.88)';
  ctx.beginPath(); ctx.roundRect(150, 722, 980, 54, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(242,178,52,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
  text(ctx, 'KEYS: WASD MOVE · J PASS · K THROUGH · HOLD L SHOOT · I LOB · SHIFT SPRINT · TAB SWITCH', 640, 745, { size: 11.5, weight: 700, align: 'center', color: INK.cream });
  text(ctx, 'ON IPAD: LEFT STICK TO MOVE, BUTTONS TO PASS, SHOOT AND LOB', 640, 765, { size: 10.5, align: 'center', color: 'rgba(246,240,226,0.8)' });
}
