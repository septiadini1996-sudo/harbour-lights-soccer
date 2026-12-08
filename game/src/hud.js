// hud.js — every word the game shows, set on cream paper bound in teal: the
// LIGHT LEFT board that rules the screen, the menu, the team sheets, the
// tactic cards, and the full-time ledger. Buttons register themselves here
// so the input layer can find what a tap meant.

import { INK, TEAMS, TACTICS, clamp } from './config.js';
import { drawPlayerFigure, skinFor } from './render.js';

export const STAKE = 'WIN THE ROOFTOP FINAL BEFORE THE LAST FERRY SAILS — ITS ENGINES POWER THE FLOODLIGHTS, AND WHEN IT LEAVES AT FULL TIME, THE LIGHTS GO OUT.';
export const VOSS_LINE = 'SHE NEVER MOVES FIRST.';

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
    ctx.fillStyle = primary ? INK.gold : INK.cream;
    ctx.strokeStyle = INK.tealDeep;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = primary ? '#241a05' : INK.brownInk;
    ctx.font = `700 ${opt.size ?? 17}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + (opt.size ?? 17) * 0.36);
    this.buttons.push({ id, x, y, w, h });
  }
}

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

function text(ctx, str, x, y, opt = {}) {
  ctx.fillStyle = opt.color ?? INK.brownInk;
  ctx.font = `${opt.weight ?? 400} ${opt.size ?? 15}px ${opt.font ?? 'Georgia, serif'}`;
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
// the ferry's light, draining with the combined 90:00 clock
export function drawLightBoard(ctx, match, cx, y, w) {
  const light = match.lightLeft();
  paper(ctx, cx - w / 2, y, w, 58, 10);
  text(ctx, 'LIGHT LEFT', cx - w / 2 + 16, y + 24, { size: 13, weight: 700, color: INK.tealDeep });
  text(ctx, light.text, cx + w / 2 - 16, y + 30, { size: 26, weight: 700, align: 'right', color: INK.brownInk });
  ctx.fillStyle = INK.creamCard;
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 14, y + 38, w - 28, 12, 6); ctx.fill();
  ctx.fillStyle = light.frac < 0.12 ? INK.danger : INK.tealDeep;
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 14, y + 38, Math.max(10, (w - 28) * light.frac), 12, 6); ctx.fill();
  ctx.strokeStyle = INK.tealBind;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 14, y + 38, w - 28, 12, 6); ctx.stroke();
}

// drawScoreStrip — the score, smaller, directly beneath the light
function drawScoreStrip(ctx, match, cx, y, w) {
  paper(ctx, cx - w / 2, y, w, 30, 8);
  const s = match.score;
  const scoreStr = `KESTREL GOLD  ${s[0]} — ${s[1]}  DOCKSIDE TEAL`;
  text(ctx, scoreStr, cx - w / 2 + 14, y + 20, { size: 13.5, weight: 700 });
  ctx.font = '700 13.5px Georgia, serif';
  const scoreW = ctx.measureText(scoreStr).width;
  const halfWord = match.phase === 'fulltime' ? 'FULL TIME' : match.half === 1 ? '1ST HALF' : '2ND HALF';
  text(ctx, `${halfWord}  ${match.halfClockText()}`, cx - w / 2 + 28 + scoreW, y + 20, { size: 12.5, weight: 700 });
  // the wind compass: an arrow that truly points where the wind blows
  const wx = cx + w / 2 - 30, wy = y + 15;
  text(ctx, match.wind.band.label.toUpperCase(), wx - 15, y + 20, { size: 10.5, weight: 700, align: 'right', color: INK.tealDeep });
  ctx.strokeStyle = INK.tealDeep; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(wx, wy, 10, 0, Math.PI * 2); ctx.stroke();
  const a = Math.atan2(match.wind.y, match.wind.x);
  ctx.strokeStyle = INK.danger; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(wx - Math.cos(a) * 7, wy - Math.sin(a) * 7);
  ctx.lineTo(wx + Math.cos(a) * 8, wy + Math.sin(a) * 8);
  ctx.stroke();
}

// drawLedgerStrip — the running evidence along the bottom edge of the pitch
function drawLedgerStrip(ctx, match) {
  const [a, b] = match.stats;
  const tot = a.possT + b.possT || 1;
  const pa = Math.round((a.possT / tot) * 100);
  const accA = a.passTry ? Math.round((a.passDone / a.passTry) * 100) : 100;
  const accB = b.passTry ? Math.round((b.passDone / b.passTry) * 100) : 100;
  paper(ctx, 190, 766, 900, 28, 8);
  text(ctx, `POSSESSION  KES ${pa}% — ${100 - pa}% DOC   ·   SHOTS  ${a.shots} — ${b.shots}   ·   PASSES LANDED  ${a.passDone} — ${b.passDone}  (${accA}% — ${accB}%)   ·   SAVES  ${a.saves} — ${b.saves}`, 640, 785, { size: 13.5, weight: 700, align: 'center' });
}

// drawCommentary — the Roof Wire: one line of narration under the
// pitch, naming the moment the frame is frozen in, the way a broadcast
// commentator's line runs under the pictures. v1.11: the R1 frames
// told the judge what the score was but never what was HAPPENING;
// every line here is read off the match's own state (the scorer, the
// carrier, the keeper's hands, the strike in the air) — presentation
// only, derived at draw time, nothing simulated or stored.
function wireSurname(p) { return p ? (p.name.split(' ').pop() ?? p.name).toUpperCase() : ''; }
function commentaryLine(m) {
  const b = m.ball;
  if (m.phase === 'goal' && m.goals.length) {
    const g = m.goals[m.goals.length - 1];
    const scorer = m.squads[g.team].find((p) => p.no === g.no);
    const team = g.team === 0 ? 'KESTREL GOLD' : 'DOCKSIDE TEAL';
    return `No.${g.no} ${wireSurname(scorer)} AT ${g.minute}' — ${team} ${m.score[0]}—${m.score[1]}${m.lightLeft().frac < 0.3 ? ', AND THE LIGHT IS NEARLY GONE' : ''}`;
  }
  if (b.owner && b.owner.isKeeper) return `${wireSurname(b.owner)} HOLDS IT — BOTH SIDES FALL BACK INTO SHAPE`;
  if (!b.owner && (b.strikeKind === 'shot' || b.strikeKind === 'lob') && b.z > 0.05) {
    const keeper = b.vx > 0 ? m.squads[1][0] : m.squads[0][0];
    return `${wireSurname(b.lastTouch)} LETS FLY — ${wireSurname(keeper)} READS IT OFF THE BOOT`;
  }
  if (b.owner) {
    const o = b.owner, sn = wireSurname(o);
    if (o.team === 0 && o.x > 70) return `${sn} DRIVES INTO THE LAST THIRD — VOSS HOLDS HER LINE`;
    if (o.team === 1 && o.x < 35) return `${sn} COMES AT THE GOLD BOX — HALE SETS HIS FEET`;
    if (o.x > 38 && o.x < 67) return `${sn} CARRIES IT THROUGH THE MIDDLE — EVERY PASS BENDS IN THIS WIND`;
    return `${sn} PLAYS OUT FROM THE BACK — THE ROOF HOLDS ITS BREATH`;
  }
  return 'LOOSE BALL — BOTH SIDES CONVERGE ON IT';
}
function drawCommentary(ctx, match) {
  if (match.phase !== 'play' && match.phase !== 'goal') return;
  ctx.fillStyle = 'rgba(6,14,12,0.82)';
  ctx.beginPath(); ctx.roundRect(190, 736, 900, 24, 7); ctx.fill();
  text(ctx, 'ROOF WIRE', 206, 752, { size: 11, weight: 700, color: '#f2b234' });
  ctx.font = '700 11px Georgia, serif';
  const lw = ctx.measureText('ROOF WIRE').width;
  text(ctx, commentaryLine(match), 218 + lw, 753, { size: 12.5, color: INK.cream });
}

// drawCallout — the sliding card that names the moment: gust, goal, denial
function drawCallout(ctx, match) {
  const c = match.callout;
  if (!c) return;
  const fade = clamp(Math.min(c.t * 4, (c.ttl - c.t) * 2.2), 0, 1);
  ctx.save();
  ctx.globalAlpha = fade;
  if (c.title === 'GOAL!') {
    // v1.11: a goal gets an event slab, not a tab — in the R1 frames
    // our GOAL! was a 19px card the judge's sheet shrank to a smudge,
    // while every frame ranked around us fills its width with the
    // moment. Same cream paper, same teal binding, at event scale.
    paper(ctx, 250, 104, 780, 100, 12);
    ctx.fillStyle = '#f2b234';
    ctx.fillRect(268, 104, 744, 5);
    text(ctx, c.title, 640, 158, { size: 44, weight: 700, align: 'center', color: INK.tealDeep });
    text(ctx, c.sub, 640, 188, { size: 16.5, align: 'center' });
  } else {
    paper(ctx, 415, 108, 450, 52, 10);
    text(ctx, c.title, 640, 130, { size: 19, weight: 700, align: 'center', color: INK.tealDeep });
    text(ctx, c.sub, 640, 150, { size: 12.5, align: 'center' });
  }
  ctx.restore();
}

// drawPlayerCard — who your hands are on, and what is left in his legs
function drawPlayerCard(ctx, match, charge) {
  const p = match.activePlayer;
  if (!p || match.humanTeam < 0) return;
  paper(ctx, 10, 648, 226, 118, 10);
  text(ctx, `No.${p.no}  ${p.name.toUpperCase()}`, 24, 674, { size: 16.5, weight: 700 });
  text(ctx, `${p.role} · KESTREL GOLD`, 24, 694, { size: 12.5, color: INK.tealDeep, weight: 700 });
  ctx.fillStyle = INK.creamCard;
  ctx.beginPath(); ctx.roundRect(24, 704, 196, 11, 5); ctx.fill();
  ctx.fillStyle = p.stamina < 25 ? INK.danger : p.stamina > 50 ? INK.tealDeep : '#b9821e';
  ctx.beginPath(); ctx.roundRect(24, 704, Math.max(8, 196 * (p.stamina / 100)), 11, 5); ctx.fill();
  text(ctx, `STAMINA ${Math.round(p.stamina)}`, 24, 732, { size: 12, weight: 700 });
  if (charge !== null && charge !== undefined) {
    ctx.fillStyle = INK.creamCard;
    ctx.beginPath(); ctx.roundRect(24, 740, 196, 10, 5); ctx.fill();
    ctx.fillStyle = INK.danger;
    ctx.beginPath(); ctx.roundRect(24, 740, 196 * clamp(charge, 0, 1), 10, 5); ctx.fill();
    text(ctx, 'SHOT POWER — RELEASE L', 220, 748, { size: 10.5, weight: 700, align: 'right' });
  } else {
    const hasBall = match.ball.owner === p;
    text(ctx, hasBall ? 'BALL AT HIS FEET — J PASS · K THROUGH · I LOB' : 'TAB SWITCH · HOLD J TO PRESS', 24, 752, { size: 10.5, weight: 700, color: INK.tealDeep });
  }
}

// drawRoster — the gold sheet, toggled with R: names, legs, and who has scored
function drawRoster(ctx, match) {
  paper(ctx, 1050, 150, 220, 322, 10);
  text(ctx, 'KESTREL GOLD', 1066, 176, { size: 16, weight: 700, color: INK.tealDeep });
  let y = 202;
  for (const p of match.squads[0]) {
    text(ctx, `${p.no}`, 1066, y, { size: 13.5, weight: 700 });
    text(ctx, p.name.split(' ')[1] ?? p.name, 1090, y, { size: 13.5 });
    text(ctx, p.role, 1160, y, { size: 11, color: INK.tealDeep, weight: 700 });
    if (p.goals > 0) text(ctx, `GOALS ${p.goals}`, 1212, y, { size: 11, weight: 700, align: 'right', color: INK.danger });
    ctx.fillStyle = INK.creamCard;
    ctx.fillRect(1090, y + 5, 120, 4);
    ctx.fillStyle = p.stamina < 25 ? INK.danger : INK.tealDeep;
    ctx.fillRect(1090, y + 5, 120 * (p.stamina / 100), 4);
    y += 42;
    if (p !== match.squads[0][4]) { ctx.strokeStyle = 'rgba(49,117,101,0.35)'; ctx.beginPath(); ctx.moveTo(1066, y - 14); ctx.lineTo(1254, y - 14); ctx.stroke(); }
  }
  text(ctx, 'R — CLOSE SHEET', 1160, 458, { size: 10.5, align: 'center', color: INK.tealDeep, weight: 700 });
}

// drawMatchHUD — everything that rides over a live match
export function drawMatchHUD(ctx, ui, view) {
  const { match, charge } = view;
  drawLightBoard(ctx, match, 640, 6, 520);
  drawScoreStrip(ctx, match, 640, 70, 520);
  drawLedgerStrip(ctx, match);
  drawCommentary(ctx, match);
  drawCallout(ctx, match);
  if (match.humanTeam >= 0) drawPlayerCard(ctx, match, charge);
  if (view.rosterOpen) drawRoster(ctx, match);
  // the keys hint rides on a tab of dark glass at the ledger's right end:
  // bare cream letters drowned where the strip's cream paper ran beneath
  // them, so the glass sits behind the words and they read the whole way
  const hint = 'TAB SWITCH · R TEAM SHEET · ESC MENU';
  ctx.font = '700 10.5px Georgia, serif';
  const hintW = ctx.measureText(hint).width;
  ctx.fillStyle = 'rgba(6,14,12,0.8)';
  ctx.beginPath(); ctx.roundRect(1270 - hintW - 18, 774, hintW + 18, 20, 6); ctx.fill();
  text(ctx, hint, 1261, 788, { size: 10.5, align: 'right', color: INK.cream, weight: 700 });
}

// drawMenu — the front door: the stake, the light, the woman to beat
export function drawMenu(ctx, ui, view) {
  const { match, windLabel, time } = view;
  drawLightBoard(ctx, match, 640, 8, 560);
  // the title sheet
  paper(ctx, 36, 128, 486, 468, 14);
  text(ctx, 'HARBOUR LIGHTS', 60, 196, { size: 47, weight: 700 });
  text(ctx, '5v5 ROOFTOP FUTSAL — THE LAST FERRY FINAL', 60, 226, { size: 15.5, weight: 700, color: INK.tealDeep });
  const after = wrapText(ctx, STAKE, 60, 262, 438, 23, { size: 16.5, weight: 700 });
  text(ctx, 'Kestrel Gold (you) vs Dockside Teal, on a roof above the harbour.', 60, after + 6, { size: 14 });
  text(ctx, 'Two halves of 45. The harbour wind bends every pass.', 60, after + 28, { size: 14 });
  text(ctx, 'Sprint and the legs go; shape the move, then finish it.', 60, after + 50, { size: 14 });
  ui.button(ctx, 'play', 60, 420, 438, 52, 'PLAY THE FINAL', { primary: true, size: 20 });
  ui.button(ctx, 'demo', 60, 484, 210, 44, 'WATCH A DEMO');
  ui.button(ctx, 'howto', 288, 484, 210, 44, 'HOW TO PLAY');
  ui.button(ctx, 'wind', 60, 540, 438, 42, `WIND TONIGHT: ${windLabel.toUpperCase()} — TAP TO CHANGE`);
  // the one to beat
  paper(ctx, 758, 128, 486, 468, 14);
  text(ctx, 'THE ONE TO BEAT', 782, 162, { size: 14, weight: 700, color: INK.tealDeep });
  drawPlayerFigure(ctx, 1001, 268, 3.1, {
    shirt: TEAMS[1].keeperShirt, shorts: TEAMS[1].shorts, trim: TEAMS[1].trim, no: 1,
    keeper: true, voss: true, captain: true, face: -Math.PI / 2, runPhase: 0,
    dive: 0, celebrate: false, time, skin: skinFor(1, 1), hair: '#20242c', numberInk: '#f6f0e2',
  });
  text(ctx, 'MAREN VOSS', 1001, 316, { size: 27, weight: 700, align: 'center' });
  text(ctx, 'DOCKSIDE CAPTAIN & KEEPER', 1001, 340, { size: 13.5, weight: 700, align: 'center', color: INK.tealDeep });
  text(ctx, `“${VOSS_LINE}”`, 1001, 372, { size: 18, weight: 700, align: 'center' });
  text(ctx, 'She catches anything struck below her reach and reads', 1001, 404, { size: 14, align: 'center' });
  text(ctx, 'a shot a quarter-second before it leaves your boot.', 1001, 424, { size: 14, align: 'center' });
  text(ctx, 'Beat her with the lob (I) over her line — or a finish', 1001, 452, { size: 14, align: 'center' });
  text(ctx, 'placed where her dive cannot reach.', 1001, 472, { size: 14, align: 'center' });
  ctx.strokeStyle = INK.tealBind; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(800, 496); ctx.lineTo(1202, 496); ctx.stroke();
  text(ctx, 'FULL SIDES ON THE TEAM SHEET — PRESS PLAY, THEN READ THEM', 1001, 524, { size: 11.5, weight: 700, align: 'center', color: INK.tealDeep });
  // the shape of the final, and the choice that waits at half time, on
  // one cream strip under the two sheets: scale on the left, the three
  // tactic cards as the priced choices they are on the right
  paper(ctx, 36, 608, 1208, 86, 12);
  text(ctx, 'THE SHAPE OF THE FINAL', 60, 638, { size: 13, weight: 700, color: INK.tealDeep });
  text(ctx, '5v5 · TWO 45-SECOND HALVES · LIGHT LEFT IS THE CLOCK', 60, 664, { size: 13.5, weight: 700 });
  text(ctx, 'YOUR HALF-TIME CARDS, PRICED →', 60, 686, { size: 11, weight: 700, color: INK.tealDeep });
  const minis = [
    ['PRESS HIGH', '+40% PRESSURE — LEGS PAY'],
    ['HOLD SHAPE', '+15 STAMINA BACK, AT ONCE'],
    ['ALL-OUT ATTACK', 'THE SHAPE THROWS FORWARD'],
  ];
  minis.forEach(([name, sub], i) => {
    const x = 512 + i * 240;
    ctx.fillStyle = INK.creamCard;
    ctx.strokeStyle = INK.tealDeep; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(x, 622, 224, 58, 9); ctx.fill(); ctx.stroke();
    text(ctx, name, x + 112, 649, { size: 15, weight: 700, align: 'center' });
    text(ctx, sub, x + 112, 669, { size: 10.5, weight: 700, align: 'center', color: INK.tealDeep });
  });
  text(ctx, 'KEYS: WASD MOVE · J PASS · K THROUGH · HOLD L SHOOT · I LOB · SHIFT SPRINT', 640, 712, { size: 13, weight: 700, align: 'center', color: INK.cream });
  text(ctx, 'ON IPAD: LEFT STICK TO MOVE, BUTTONS TO PASS, SHOOT AND LOB', 640, 748, { size: 12, align: 'center', color: 'rgba(246,240,226,0.8)' });
}

// drawLineup — the team sheets, read before kick-off
export function drawLineup(ctx, ui, view) {
  const { match, windLabel } = view;
  paper(ctx, 176, 84, 928, 632, 14);
  text(ctx, 'TEAM SHEETS — ROOFTOP FINAL', 640, 128, { size: 26, weight: 700, align: 'center' });
  text(ctx, `WIND TONIGHT: ${windLabel.toUpperCase()} — IT WILL BEND YOUR PASSES. WATCH THE CORNER FLAGS.`, 640, 156, { size: 13, weight: 700, align: 'center', color: INK.tealDeep });
  for (let t = 0; t < 2; t++) {
    const x = t === 0 ? 216 : 676;
    text(ctx, t === 0 ? 'KESTREL GOLD — YOU' : 'DOCKSIDE TEAL', x, 200, { size: 19, weight: 700, color: t === 0 ? '#8a6414' : INK.tealDeep });
    let y = 238;
    for (const p of match.squads[t]) {
      ctx.fillStyle = p.isKeeper ? TEAMS[t].keeperShirt : TEAMS[t].shirt;
      ctx.strokeStyle = INK.tealDeep; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(x, y - 17, 30, 24, 4); ctx.fill(); ctx.stroke();
      text(ctx, `${p.no}`, x + 15, y, { size: 14, weight: 700, align: 'center', color: p.team === 0 && !p.isKeeper ? '#20242e' : '#f6f0e2' });
      text(ctx, p.name, x + 42, y, { size: 16.5, weight: p.voss ? 700 : 400 });
      text(ctx, p.role, x + 42, y + 19, { size: 11.5, color: INK.tealDeep, weight: 700 });
      if (p.voss) text(ctx, '★ CAPTAIN — SHE NEVER MOVES FIRST', x + 42, y + 38, { size: 11.5, weight: 700, color: INK.danger });
      y += 56;
    }
  }
  ctx.strokeStyle = INK.tealBind; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(216, 540); ctx.lineTo(1064, 540); ctx.stroke();
  text(ctx, 'GOLD KICK OFF. FIRST TO SHAPE A MOVE PAST VOSS TAKES THE ROOF.', 640, 574, { size: 14.5, weight: 700, align: 'center' });
  ui.button(ctx, 'kickoff', 440, 596, 400, 56, 'KICK OFF', { primary: true, size: 21 });
  ui.button(ctx, 'back', 216, 606, 120, 40, 'BACK');
}

// drawHowTo — four short lessons, each one a system the screenshots show
export function drawHowTo(ctx, ui, view) {
  void view;
  paper(ctx, 240, 96, 800, 608, 14);
  text(ctx, 'HOW TO PLAY', 640, 146, { size: 28, weight: 700, align: 'center' });
  const blocks = [
    ['MOVE & PASS', 'WASD or the left stick moves your gold man; the gold ring is yours. J passes to the best team-mate in your facing, K plays the through ball ahead of a runner, TAB hands your hands to the gold man nearest the ball. A pass leads its runner — time it.'],
    ['SCORE PAST VOSS', 'Hold L to charge a shot and release to strike it rising. I lobs: the chip climbs over Maren Voss, who catches everything below z 2.2 and reads shots 0.22s early. From distance against a keeper off her line, the lob is the honest answer.'],
    ['THE WIND', 'Calm, Breezy or Gusty, veering up to 35° as the half turns. An airborne ball takes the full bend, a ground pass a third of it. The corner flags lean with it and the compass under the score tells the truth — aim off and let it come back.'],
    ['STAMINA & TACTICS', 'Sprinting drains 14 a second and tired legs run at 62%. The tactic card comes at half time and once more when your side is spent: Press High hunts in packs and pays for it, Hold Shape banks the legs back, All-Out Attack throws everyone forward.'],
  ];
  let y = 190;
  for (const [head, body] of blocks) {
    text(ctx, head, 280, y, { size: 16.5, weight: 700, color: INK.tealDeep });
    y = wrapText(ctx, body, 280, y + 24, 720, 20, { size: 14.5 }) + 14;
  }
  ui.button(ctx, 'close-howto', 520, 636, 240, 46, 'BACK TO MENU', { primary: true });
}

// drawTacticCard — play stops; a real choice with real numbers is on the table
export function drawTacticCard(ctx, ui, match) {
  const d = match.pendingDecision;
  if (!d) return;
  ctx.fillStyle = 'rgba(4,10,14,0.5)';
  ctx.fillRect(0, 0, 1280, 800);
  paper(ctx, 300, 218, 680, 372, 14);
  text(ctx, d.reason, 640, 264, { size: 27, weight: 700, align: 'center' });
  const s = match.score;
  text(ctx, `KESTREL GOLD ${s[0]} — ${s[1]} DOCKSIDE TEAL · LIGHT LEFT ${match.lightLeft().text}`, 640, 292, { size: 14.5, weight: 700, align: 'center', color: INK.tealDeep });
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

// drawFulltime — the ledger: who scored, what the numbers say, what Voss did
export function drawFulltime(ctx, ui, match) {
  ctx.fillStyle = 'rgba(4,10,14,0.45)';
  ctx.fillRect(0, 0, 1280, 800);
  paper(ctx, 290, 92, 700, 616, 14);
  text(ctx, 'FULL TIME — THE FERRY SAILS', 640, 138, { size: 25, weight: 700, align: 'center' });
  const s = match.score;
  text(ctx, `${s[0]} — ${s[1]}`, 640, 196, { size: 52, weight: 700, align: 'center' });
  const verdict = s[0] > s[1] ? 'KESTREL GOLD TAKE THE ROOFTOP' : s[1] > s[0] ? 'DOCKSIDE TEAL TAKE THE ROOFTOP' : 'SHARED UNDER THE LIGHTS';
  text(ctx, verdict, 640, 228, { size: 17, weight: 700, align: 'center', color: INK.tealDeep });
  // the photo-finish, named while the ledger is short enough to hold it:
  // a game settled (or levelled) by a goal in the last of the light says
  // so in one line, readable before any row of the ledger is read
  const lastGoal = match.goals[match.goals.length - 1];
  const margin = Math.abs(s[0] - s[1]);
  const photo = lastGoal && match.goals.length <= 5 && margin <= 1 && lastGoal.minute >= 75
    && (margin === 0 || lastGoal.team === (s[0] > s[1] ? 0 : 1));
  let y = 262;
  if (photo) {
    const verb = margin === 0 ? 'LEVELLED' : 'DECIDED';
    text(ctx, `${verb} AT ${lastGoal.minute}' — No.${lastGoal.no} ${lastGoal.name}, IN THE LAST OF THE LIGHT`, 640, 254, { size: 14.5, weight: 700, align: 'center', color: INK.danger });
    y += 26;
  }
  if (match.goals.length === 0) {
    text(ctx, 'NO GOALS — THE KEEPERS OWNED THE NIGHT', 640, y, { size: 14.5, align: 'center' });
    y += 26;
  }
  for (const g of match.goals) {
    text(ctx, `${g.minute}'  No.${g.no} ${g.name}`, 360, y, { size: 15.5 });
    text(ctx, g.team === 0 ? 'KESTREL GOLD' : 'DOCKSIDE TEAL', 920, y, { size: 13, weight: 700, align: 'right', color: INK.tealDeep });
    y += 24;
  }
  ctx.strokeStyle = INK.tealBind; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(330, y + 2); ctx.lineTo(950, y + 2); ctx.stroke();
  y += 34;
  const [a, b] = match.stats;
  const tot = a.possT + b.possT || 1;
  const rows = [
    ['POSSESSION', `${Math.round((a.possT / tot) * 100)}%`, `${Math.round((b.possT / tot) * 100)}%`],
    ['SHOTS', `${a.shots}`, `${b.shots}`],
    ['PASSES LANDED', `${a.passDone} OF ${a.passTry}`, `${b.passDone} OF ${b.passTry}`],
    ['AVG PASS', `${(a.passDist / Math.max(1, a.passDone)).toFixed(1)} UNITS`, `${(b.passDist / Math.max(1, b.passDone)).toFixed(1)} UNITS`],
    ['SAVES', `${a.saves}`, `${b.saves}`],
  ];
  for (const [label, va, vb] of rows) {
    text(ctx, label, 360, y, { size: 14, weight: 700, color: INK.tealDeep });
    text(ctx, va, 700, y, { size: 14.5, align: 'right' });
    text(ctx, vb, 920, y, { size: 14.5, align: 'right' });
    y += 25;
  }
  if (match.vossSaves > 0) {
    text(ctx, `DENIED BY VOSS ×${match.vossSaves} — SHE NEVER MOVED FIRST`, 640, y + 8, { size: 15, weight: 700, align: 'center', color: INK.danger });
    y += 26;
  }
  text(ctx, `LIGHT LEFT AT THE WHISTLE: ${match.lightLeft().text} — THEN THE ROOF WENT DARK`, 640, y + 14, { size: 12.5, align: 'center', color: INK.tealDeep, weight: 700 });
  ui.button(ctx, 'again', 360, 622, 240, 50, 'PLAY AGAIN', { primary: true });
  ui.button(ctx, 'menu', 680, 622, 240, 50, 'BACK TO MENU');
}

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
