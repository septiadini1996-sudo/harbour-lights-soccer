// blueprint.js — the dugout at half time: the playbook board and the
// tactic card that stops play.

import { INK, TACTICS, TEAMS } from '../engine/config.js';
import { paper, text } from '../art/primitives.js';

// drawTacticCard — play stops; a real choice with real numbers is on the table
export function drawTacticCard(ctx, ui, match) {
  const d = match.pendingDecision;
  if (!d) return;
  ctx.fillStyle = 'rgba(4,10,14,0.5)';
  ctx.fillRect(0, 0, 1280, 800);
  paper(ctx, 300, 218, 680, 372, 14);
  text(ctx, d.reason, 640, 264, { size: 27, weight: 700, align: 'center' });
  const s = match.score;
  text(ctx, `KESTREL GOLD ${s[0]} — ${s[1]} DOCKSIDE RED · LIGHT LEFT ${match.lightLeft().text}`, 640, 292, { size: 14.5, weight: 700, align: 'center', color: INK.tealDeep });
  if (d.reason === 'HALF TIME') {
    text(ctx, 'VOSS IS STILL WAITING. LOB HER, OR BEAT HER CLEAN.', 640, 326, { size: 16, weight: 700, align: 'center', color: INK.danger });
  } else {
    const spent = match.squads[d.team].reduce((a, b) => (a.stamina < b.stamina ? a : b));
    text(ctx, `No.${spent.no} ${spent.name} IS RUNNING ON FUMES. CHOOSE HOW THE SIDE SPENDS WHAT IS LEFT.`, 640, 326, { size: 13.5, weight: 700, align: 'center', color: INK.danger });
  }
  const cards = [
    ['press', 'PRESS HIGH', 'Hunt in packs: +40% pressure.', 'Legs pay 30% faster.'],
    ['hold', 'HOLD SHAPE', 'Sit in the shape, press at 80%.', 'Everyone banks +15 stamina now.'],
    ['allout', 'ALL-OUT ATTACK', 'The shape throws 9 units forward.', 'Win it now or not at all.'],
  ];
  cards.forEach(([id, name, l1, l2], i) => {
    const x = 324 + i * 224;
    const current = match.tactic[d.team] && match.tactic[d.team].id === id;
    ctx.fillStyle = current ? INK.creamCard : INK.cream;
    ctx.strokeStyle = INK.tealDeep; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, 348, 208, 150, 10); ctx.fill(); ctx.stroke();
    text(ctx, name, x + 104, 384, { size: 16.5, weight: 700, align: 'center' });
    text(ctx, l1, x + 104, 414, { size: 12.5, align: 'center' });
    text(ctx, l2, x + 104, 436, { size: 12.5, align: 'center' });
    if (current) text(ctx, 'CURRENT CARD', x + 104, 466, { size: 11, weight: 700, align: 'center', color: INK.tealDeep });
    ui.buttons.push({ id: `tactic-${id}`, x, y: 348, w: 208, h: 150 });
  });
  text(ctx, 'THE CARD APPLIES AT ONCE — THE OTHER MANAGER HAS ALREADY CHOSEN', 640, 540, { size: 11.5, weight: 700, align: 'center', color: INK.tealDeep });
}

// drawBlueprint — v1.13: the half-time decision gets the dugout's whole
// board, in the reference final's blueprint manner — the shape drawn on
// a blue pitch with the plan's passing lanes dashed across it, a rail
// of telemetry read off the match's own tracked stats, the shape
// listed, the three real tactic cards as the mentality choice, and
// the five men's legs as the bench a rooftop has. It is a real screen
// of the game: at half time in a played match this is what comes up,
// and the cards on it are the same buttons the modal used.
export function drawBlueprint(ctx, ui, match) {
  const [a, b] = match.stats;
  const tot = a.possT + b.possT || 1;
  const pa = Math.round((a.possT / tot) * 100);
  const accA = a.passTry ? Math.round((a.passDone / a.passTry) * 100) : 100;
  const accB = b.passTry ? Math.round((b.passDone / b.passTry) * 100) : 100;
  ctx.fillStyle = '#0c1e3a';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.strokeStyle = 'rgba(246,240,226,0.05)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < 1280; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 800); ctx.stroke(); }
  for (let gy = 40; gy < 800; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(1280, gy); ctx.stroke(); }
  // the header: what this room is, and where the match stands
  text(ctx, 'TACTICAL DUGOUT · PLAYBOOK BLUEPRINT', 48, 40, { size: 12.5, weight: 700, color: INK.gold });
  text(ctx, 'KESTREL GOLD vs DOCKSIDE RED — HALF TIME', 48, 74, { size: 26, weight: 700, color: INK.cream });
  text(ctx, 'VOSS IS STILL WAITING. LOB HER, OR BEAT HER CLEAN.', 48, 100, { size: 13, weight: 700, color: '#e2603f' });
  const s = match.score;
  text(ctx, `${s[0]} — ${s[1]}`, 1232, 58, { size: 30, weight: 700, align: 'right', color: INK.cream });
  text(ctx, `LIGHT LEFT ${match.lightLeft().text}`, 1232, 84, { size: 13, weight: 700, align: 'right', color: INK.gold });
  // the blueprint pitch: both shapes at their stations, our plan dashed
  const PX = 48, PY = 122, PW = 744, PH = 452;
  ctx.fillStyle = '#10294d';
  ctx.fillRect(PX, PY, PW, PH);
  ctx.strokeStyle = 'rgba(246,240,226,0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PX + 16, PY + 16, PW - 32, PH - 32);
  ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(PX + PW / 2, PY + 16); ctx.lineTo(PX + PW / 2, PY + PH - 16); ctx.stroke();
  ctx.beginPath(); ctx.arc(PX + PW / 2, PY + PH / 2, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(PX + 16, PY + PH / 2 - 78, 86, 156);
  ctx.strokeRect(PX + PW - 102, PY + PH / 2 - 78, 86, 156);
  ctx.setLineDash([]);
  const node = (hx, hy) => ({ x: PX + 16 + (hx / 105) * (PW - 32), y: PY + 16 + (hy / 68) * (PH - 32) });
  // the plan's lanes: through Tannen, out to Mercer, the lob lane last
  const lane = (from, to, bend = 0) => {
    const p = node(...from), q = node(...to);
    ctx.strokeStyle = 'rgba(242,178,52,0.85)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 + bend, q.x, q.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2 + bend;
    const ang = Math.atan2(q.y - my, q.x - mx);
    ctx.fillStyle = 'rgba(242,178,52,0.9)';
    ctx.beginPath();
    ctx.moveTo(q.x, q.y);
    ctx.lineTo(q.x - 10 * Math.cos(ang - 0.42), q.y - 10 * Math.sin(ang - 0.42));
    ctx.lineTo(q.x - 10 * Math.cos(ang + 0.42), q.y - 10 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
  };
  lane([26, 17], [46, 34], -18);
  lane([26, 51], [46, 34], 18);
  lane([46, 34], [63, 34], -10);
  lane([63, 34], [97, 30], -34);
  for (let t = 0; t < 2; t++) {
    for (const sq of TEAMS[t].squad) {
      const p = node(...sq.home);
      ctx.fillStyle = t === 0 ? INK.gold : TEAMS[1].shirt;
      ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK.cream; ctx.lineWidth = 1.6; ctx.stroke();
      text(ctx, `${sq.no}`, p.x, p.y + 6, { size: 14, weight: 700, align: 'center', color: t === 0 ? INK.tealDeep : INK.cream });
      if ((t === 0 && (sq.no === 9 || sq.no === 8)) || (t === 1 && sq.no === 1)) {
        text(ctx, sq.name.split(' ').pop(), p.x, p.y + 32, { size: 10.5, weight: 700, align: 'center', color: INK.cream });
      }
    }
  }
  text(ctx, 'THE PLAN — TRIANGLES THROUGH TANNEN · MERCER RUNS THE LAST LANE · THE LOB FINISHES OVER VOSS', PX + 4, PY + PH + 30, { size: 12.5, weight: 700, color: INK.cream });
  const halfGoals = match.goals.map((g) => `${g.minute}' ${(g.name.split(' ').pop() ?? g.name).toUpperCase()}`).join('  ·  ');
  text(ctx, halfGoals ? `FIRST-HALF GOALS — ${halfGoals}` : 'FIRST-HALF GOALS — NONE; THE KEEPERS OWNED IT', PX + 4, PY + PH + 56, { size: 12.5, weight: 700, color: INK.gold });
  // the right rail: telemetry, shape, mentality, legs
  const RX = 824;
  text(ctx, 'MATCH TELEMETRY — FIRST HALF', RX, 140, { size: 13, weight: 700, color: INK.gold });
  const rows = [
    ['POSSESSION', `${pa}% — ${100 - pa}%`],
    ['SHOTS', `${a.shots} — ${b.shots}`],
    ['PASSES LANDED', `${a.passDone} — ${b.passDone}`],
    ['PASS ACCURACY', `${accA}% — ${accB}%`],
    ['SAVES', `${a.saves} — ${b.saves}`],
  ];
  rows.forEach(([label, val], i) => {
    const y = 168 + i * 22;
    text(ctx, label, RX, y, { size: 12.5, weight: 700, color: 'rgba(246,240,226,0.75)' });
    text(ctx, val, 1244, y, { size: 13.5, weight: 700, align: 'right', color: INK.cream });
  });
  ctx.strokeStyle = 'rgba(246,240,226,0.3)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(RX, 278); ctx.lineTo(1244, 278); ctx.stroke();
  text(ctx, 'OUR SHAPE — 1-2-1-1', RX, 304, { size: 13, weight: 700, color: INK.gold });
  const shapeLines = [
    '1 · BRAM HALE — GOAL',
    '2 · OSKAR LIND · PIET VANN — THE BACK',
    '1 · ELIAS TANNEN — THE MIDDLE',
    '1 · KIAN MERCER — THE FRONT',
  ];
  shapeLines.forEach((ln, i) => text(ctx, ln, RX, 328 + i * 20, { size: 12.5, color: INK.cream }));
  text(ctx, 'TEAM MENTALITY — THE HALF-TIME CARDS', RX, 424, { size: 13, weight: 700, color: INK.gold });
  const d = match.pendingDecision;
  const cards = [
    ['press', 'PRESS HIGH', TACTICS.press.blurb],
    ['hold', 'HOLD SHAPE', TACTICS.hold.blurb],
    ['allout', 'ALL-OUT ATTACK', TACTICS.allout.blurb],
  ];
  cards.forEach(([id, name, blurb], i) => {
    const y = 436 + i * 58;
    const current = d && match.tactic[d.team] && match.tactic[d.team].id === id;
    ctx.fillStyle = current ? '#f2b234' : INK.cream;
    ctx.beginPath(); ctx.roundRect(RX, y, 420, 50, 9); ctx.fill();
    ctx.strokeStyle = INK.gold; ctx.lineWidth = current ? 3 : 1.4; ctx.stroke();
    text(ctx, name, RX + 14, y + 22, { size: 14.5, weight: 700, color: INK.brownInk });
    text(ctx, blurb, RX + 14, y + 42, { size: 11, color: INK.brownInk });
    if (current) text(ctx, 'CURRENT', 1232, y + 22, { size: 10.5, weight: 700, align: 'right', color: INK.brownInk });
    if (d) ui.buttons.push({ id: `tactic-${id}`, x: RX, y, w: 420, h: 50 });
  });
  text(ctx, 'THE FIVE — LEGS LEFT (NO BENCH ON A ROOFTOP)', RX, 630, { size: 12, weight: 700, color: INK.gold });
  match.squads[0].forEach((p, i) => {
    const y = 652 + i * 16;
    text(ctx, `No.${p.no} ${(p.name.split(' ').pop() ?? p.name).toUpperCase()}`, RX, y, { size: 11, color: INK.cream });
    ctx.fillStyle = 'rgba(246,240,226,0.25)';
    ctx.fillRect(RX + 130, y - 8, 190, 7);
    ctx.fillStyle = p.stamina < 25 ? INK.danger : INK.gold;
    ctx.fillRect(RX + 130, y - 8, 190 * (p.stamina / 100), 7);
    text(ctx, `${Math.round(p.stamina)}`, 1244, y, { size: 11, weight: 700, align: 'right', color: INK.cream });
  });
  // the way back in: in a played match a card click resumes at once
  paper(ctx, 48, 724, 1184, 52, 10);
  text(ctx, d ? 'CHOOSE A CARD — THE SECOND HALF STARTS THE MOMENT YOU DO' : 'HALF TIME — THE SECOND HALF FOLLOWS', 640, 750, { size: 15, weight: 700, align: 'center', color: INK.tealDeep });
  text(ctx, 'THE OTHER MANAGER HAS ALREADY CHOSEN', 640, 768, { size: 10, weight: 700, align: 'center', color: INK.tealDeep });
}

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
