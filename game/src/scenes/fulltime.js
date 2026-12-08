// fulltime.js — the ledger at the whistle: champion, stars, scorers,
// the night in beats, and the goal frozen beside it.

import { INK, TEAMS } from '../engine/config.js';
import { paper, text, drawShield } from '../art/primitives.js';
import { drawBroadcastBar } from './matchHud.js';
import { drawSceneWindow } from '../art/scene.js';

// drawFulltime — the ledger: who scored, what the numbers say, what Voss
// did. v1.12: the frame split the way the reference final splits it.
// v1.13: the rating and the story ladder joined the ledger, and the
// decider's frozen moment took the scene beside it. v1.14 (Cio's
// order, 8 Dec 08:45 — "Buat seperti ini" over the reference's
// full-time frame itself): the ledger grows to the reference's
// measure — an eyebrow, the champion's name at display size, the
// rating, a score line carrying both clubs' shields, the scorers,
// the night's numbers as a 2x2 grid of tiles, the ladder with its
// rungs ticked and the decider's rung starred, and the two big
// buttons inside the ledger — and the scene at the right becomes a
// broadcast WINDOW holding the whole pitch: every line, all four
// light cones, the full crowd band, the decider frozen under his
// banner. A bar along the foot of the frame carries the scorer's
// card, the wire's last line, and the controls, the way the
// reference's frame runs its broadcast bar along the bottom. Every
// number is still read off the match's own tracked stats.
export function drawFulltime(ctx, ui, match, view = {}) {
  const s = match.score;
  const lastGoal = match.goals[match.goals.length - 1];
  const margin = Math.abs(s[0] - s[1]);
  // the photo-finish, named while the ledger is short enough to hold
  // it: a game settled (or levelled) by a goal in the last of the
  // light says so in one line, before any row of the ledger is read
  const photo = lastGoal && match.goals.length <= 5 && margin <= 1 && lastGoal.minute >= 75
    && (margin === 0 || lastGoal.team === (s[0] > s[1] ? 0 : 1));
  // the ledger rates its own night, in stars, out of the night's real
  // events — a crowded scoresheet, a finish in the last of the light,
  // and a keeper who kept saying no are what earn them
  const stars = Math.min(5, 2 + (match.goals.length >= 3 ? 1 : 0) + (photo ? 1 : 0) + (match.vossSaves >= 2 ? 1 : 0));
  const winner = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1;

  // the backdrop, the broadcast window, and the bar the match was
  // played under
  ctx.fillStyle = '#04070f';
  ctx.fillRect(0, 0, 1280, 800);
  if (view.scene) drawSceneWindow(ctx, view.scene, view.crowd ?? null, view.time ?? 0, 596, 84, 656, 628);
  drawBroadcastBar(ctx, match, 640, 6, 940);

  // ---- the ledger --------------------------------------------------
  paper(ctx, 28, 84, 552, 628, 14);
  const CX = 304;
  text(ctx, '★ FULL TIME — THE FERRY SAILS', CX, 122, { size: 12.5, weight: 700, align: 'center', color: INK.tealDeep });
  text(ctx, winner >= 0 ? TEAMS[winner].name : 'HONOURS SHARED', CX, 168, { size: 44, weight: 700, align: 'center', color: INK.tealDeep });
  // the rating line: label, stars, and the whistle, centred as one
  {
    const label = 'MATCH RATING ', starStr = '★'.repeat(stars) + '☆'.repeat(5 - stars), rest = ' · FULL TIME';
    ctx.font = '700 13px Georgia, serif';
    const wL = ctx.measureText(label).width;
    ctx.font = '700 15px Georgia, serif';
    const wS = ctx.measureText(starStr).width;
    ctx.font = '700 13px Georgia, serif';
    const wR = ctx.measureText(rest).width;
    const rx = CX - (wL + wS + wR) / 2;
    text(ctx, label, rx, 196, { size: 13, weight: 700, color: INK.tealDeep });
    text(ctx, starStr, rx + wL, 197, { size: 15, weight: 700, color: '#b9821e' });
    text(ctx, rest, rx + wL + wS, 196, { size: 13, weight: 700, color: INK.tealDeep });
  }
  // the score line, carrying both clubs' shields
  drawShield(ctx, 150, 212, 34, 44, INK.gold, 'K', INK.tealDeep);
  drawShield(ctx, 424, 212, 34, 44, TEAMS[1].shirt, 'D', INK.cream);
  text(ctx, 'KES', 244, 243, { size: 15, weight: 700, align: 'right' });
  text(ctx, `${s[0]} — ${s[1]}`, CX, 247, { size: 40, weight: 700, align: 'center' });
  text(ctx, 'DOC', 364, 243, { size: 15, weight: 700 });
  let y = 282;
  if (photo) {
    const verb = margin === 0 ? 'LEVELLED' : 'DECIDED';
    text(ctx, `${verb} AT ${lastGoal.minute}' — No.${lastGoal.no} ${lastGoal.name}, IN THE LAST OF THE LIGHT`, CX, y, { size: 12.5, weight: 700, align: 'center', color: INK.danger });
    y += 24;
  }
  if (match.goals.length === 0) {
    text(ctx, 'NO GOALS — THE KEEPERS OWNED THE NIGHT', CX, y + 4, { size: 14.5, align: 'center' });
    y += 26;
  }
  const rowH = match.goals.length >= 5 ? 19 : 22;
  for (const g of match.goals) {
    text(ctx, `${g.minute}'  No.${g.no} ${g.name}`, 56, y, { size: 14.5 });
    text(ctx, g.team === 0 ? 'KESTREL GOLD' : 'DOCKSIDE RED', 552, y, { size: 11.5, weight: 700, align: 'right', color: INK.tealDeep });
    y += rowH;
  }
  ctx.strokeStyle = INK.tealBind; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(56, y + 4); ctx.lineTo(552, y + 4); ctx.stroke();
  y += 16;
  // the night's numbers as tiles, two by two — every figure off the
  // tracked stats, each pair reading Gold first, Dockside second
  const [a, b] = match.stats;
  const tot = a.possT + b.possT || 1;
  const pa = Math.round((a.possT / tot) * 100);
  const accA = a.passTry ? Math.round((a.passDone / a.passTry) * 100) : 100;
  const accB = b.passTry ? Math.round((b.passDone / b.passTry) * 100) : 100;
  const avgA = (a.passDist / Math.max(1, a.passDone)).toFixed(1);
  const avgB = (b.passDist / Math.max(1, b.passDone)).toFixed(1);
  const tiles = [
    ['POSSESSION', `${pa}%`, `DOCKSIDE ${100 - pa}%`],
    ['SHOTS', `${a.shots} — ${b.shots}`, 'GOLD — DOCKSIDE'],
    ['PASSES LANDED', `${a.passDone} — ${b.passDone}`, `ACCURACY ${accA}% — ${accB}%`],
    ['SAVES', `${a.saves} — ${b.saves}`, `AVG PASS ${avgA} — ${avgB}`],
  ];
  tiles.forEach(([label, big, sub], i) => {
    const tx = 56 + (i % 2) * 252, ty = y + Math.floor(i / 2) * 62;
    ctx.fillStyle = INK.creamCard;
    ctx.strokeStyle = INK.tealDeep; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(tx, ty, 244, 54, 9); ctx.fill(); ctx.stroke();
    text(ctx, label, tx + 14, ty + 20, { size: 10, weight: 700, color: INK.tealDeep });
    text(ctx, big, tx + 14, ty + 45, { size: 21, weight: 700 });
    text(ctx, sub, tx + 230, ty + 45, { size: 9.5, weight: 700, align: 'right', color: INK.tealDeep });
  });
  y += 124;
  if (match.vossSaves > 0) {
    text(ctx, `DENIED BY VOSS ×${match.vossSaves} — SHE NEVER MOVED FIRST`, CX, y + 8, { size: 13.5, weight: 700, align: 'center', color: INK.danger });
    y += 26;
  }
  // the night as a ladder of its own beats — the goals themselves, in
  // order, each tile a rung and each rung ticked; the decider's rung
  // carries the star. A short night fills its empty rungs with the
  // whistle marks it did reach.
  text(ctx, 'THE NIGHT, IN BEATS', 56, y + 14, { size: 11.5, weight: 700, color: INK.tealDeep });
  const beats = match.goals.slice(0, 3).map((g) => [`${g.minute}'`, (g.name.split(' ').pop() ?? g.name).toUpperCase(), g === lastGoal]);
  for (const filler of [['0\'', 'UNDER FULL LIGHT', false], ['45\'', 'THE CARDS COME OUT', false], ['90\'', 'THE FERRY SAILS', false]]) {
    if (beats.length >= 3) break;
    beats.push(filler);
  }
  beats.forEach(([top, sub, isLast], i) => {
    const tx = 56 + i * 169, ty = y + 22;
    ctx.fillStyle = INK.creamCard;
    ctx.strokeStyle = isLast ? INK.gold : INK.tealDeep; ctx.lineWidth = isLast ? 2.4 : 1.6;
    ctx.beginPath(); ctx.roundRect(tx, ty, 157, 44, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK.gold;
    ctx.beginPath(); ctx.arc(tx + 17, ty + 22, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, '✓', tx + 17, ty + 26, { size: 11, weight: 700, align: 'center', color: INK.tealDeep });
    text(ctx, top, tx + 32, ty + 21, { size: 14.5, weight: 700 });
    text(ctx, sub, tx + 32, ty + 37, { size: 9, weight: 700, color: INK.tealDeep });
    if (isLast) text(ctx, '★', tx + 143, ty + 20, { size: 13, weight: 700, align: 'center', color: '#b9821e' });
  });
  y += 78;
  text(ctx, `LIGHT LEFT AT THE WHISTLE: ${match.lightLeft().text} — THEN THE ROOF WENT DARK`, CX, y + 4, { size: 11, align: 'center', color: INK.tealDeep, weight: 700 });
  ui.button(ctx, 'again', 56, 656, 240, 46, 'PLAY AGAIN', { primary: true });
  ui.button(ctx, 'menu', 312, 656, 240, 46, 'BACK TO MENU');

  // ---- the banner over the window ----------------------------------
  // the moment the scene below is frozen in, named at banner scale in
  // navy and gold across the window's head
  if (lastGoal && (photo || lastGoal.minute >= 78)) {
    ctx.fillStyle = 'rgba(6,12,24,0.92)';
    ctx.beginPath(); ctx.roundRect(612, 108, 624, 64, 10); ctx.fill();
    ctx.strokeStyle = INK.gold; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, `★ GOAL! · ${lastGoal.minute}'`, 632, 142, { size: 24, weight: 700, color: INK.gold });
    text(ctx, `No.${lastGoal.no} ${lastGoal.name} — ${photo ? 'THE DECIDER, IN THE LAST OF THE LIGHT' : 'STRUCK LATE, UNDER DYING LIGHT'}`, 632, 162, { size: 11.5, weight: 700, color: INK.cream });
  }

  // ---- the foot of the frame ----------------------------------------
  // the scorer's card at the left, the wire's last line in the
  // middle, and the honest controls at the right
  ctx.fillStyle = '#0a1526';
  ctx.beginPath(); ctx.roundRect(28, 730, 1224, 58, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(246,240,226,0.25)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(28, 730, 1224, 58, 10); ctx.stroke();
  const hero = lastGoal ? match.squads[lastGoal.team].find((p) => p.no === lastGoal.no) : match.squads[0][4];
  if (hero) {
    text(ctx, `No.${hero.no} ${hero.name} · ${hero.role}`, 48, 756, { size: 13, weight: 700, color: INK.cream });
    ctx.fillStyle = 'rgba(246,240,226,0.25)';
    ctx.beginPath(); ctx.roundRect(48, 764, 150, 7, 3); ctx.fill();
    ctx.fillStyle = hero.stamina < 25 ? INK.danger : INK.gold;
    ctx.beginPath(); ctx.roundRect(48, 764, Math.max(6, 150 * (hero.stamina / 100)), 7, 3); ctx.fill();
    text(ctx, `STAMINA ${Math.round(hero.stamina)}`, 206, 772, { size: 10, weight: 700, color: INK.cream });
  }
  const wire = match.goals.length === 0
    ? 'FULL TIME — NO GOALS; THE KEEPERS OWNED THE NIGHT, AND THE FERRY SAILS'
    : winner >= 0
      ? `FULL TIME — ${TEAMS[winner].name} TAKE THE ROOFTOP, ${s[0]}—${s[1]}; THE FERRY SAILS AND THE LIGHTS GO OUT`
      : `FULL TIME — LEVEL AT ${s[0]}—${s[1]}; THE FERRY SAILS WITH THE ROOF SHARED`;
  text(ctx, 'ROOF WIRE', 356, 756, { size: 10.5, weight: 700, color: INK.gold });
  text(ctx, wire, 356, 774, { size: 11.5, color: INK.cream });
  text(ctx, 'CLICK OR TAP — PLAY AGAIN · BACK TO MENU', 1232, 764, { size: 10.5, weight: 700, align: 'right', color: INK.cream });
}

// drawTouchControls — the iPad hands: a stick on the left, the verbs on the right
