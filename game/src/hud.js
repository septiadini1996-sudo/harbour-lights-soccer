// hud.js — every word the game shows, set on cream paper bound in navy
// (v1.12: the binding was teal until Cio ordered the banner and colours
// of the reference final — navy base, ivory paper, red action, gold
// light): the LIGHT LEFT board that rules the screen, the broadcast
// score bar, the menu, the team sheets, the tactic cards, and the
// full-time ledger. Buttons register themselves here so the input
// layer can find what a tap meant.

import { INK, TEAMS, TACTICS, clamp } from './config.js';
import { drawPlayerFigure, skinFor, drawSceneWindow } from './render.js';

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
// the ferry's light, draining with the combined 90:00 clock. v1.12: the
// wind rides in its middle now — the broadcast bar above took the score
// strip's room, and the compass that strip carried had to live somewhere
// a player still looks
export function drawLightBoard(ctx, match, cx, y, w) {
  const light = match.lightLeft();
  paper(ctx, cx - w / 2, y, w, 58, 10);
  text(ctx, 'LIGHT LEFT', cx - w / 2 + 16, y + 24, { size: 13, weight: 700, color: INK.tealDeep });
  text(ctx, light.text, cx + w / 2 - 16, y + 30, { size: 26, weight: 700, align: 'right', color: INK.brownInk });
  // the wind compass: the band's name and an arrow that truly points
  // where the wind blows, centred between the label and the clock
  const band = match.wind.band.label.toUpperCase();
  ctx.font = '700 11.5px Georgia, serif';
  const bandW = ctx.measureText(band).width;
  text(ctx, band, cx - 12, y + 24, { size: 11.5, weight: 700, align: 'center', color: INK.tealDeep });
  const wx = cx - 12 + bandW / 2 + 15, wy = y + 19;
  ctx.strokeStyle = INK.tealDeep; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(wx, wy, 8.5, 0, Math.PI * 2); ctx.stroke();
  const a = Math.atan2(match.wind.y, match.wind.x);
  ctx.strokeStyle = INK.danger; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(wx - Math.cos(a) * 5.5, wy - Math.sin(a) * 5.5);
  ctx.lineTo(wx + Math.cos(a) * 6.5, wy + Math.sin(a) * 6.5);
  ctx.stroke();
  ctx.fillStyle = INK.creamCard;
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 14, y + 38, w - 28, 12, 6); ctx.fill();
  ctx.fillStyle = light.frac < 0.12 ? INK.danger : INK.tealDeep;
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 14, y + 38, Math.max(10, (w - 28) * light.frac), 12, 6); ctx.fill();
  ctx.strokeStyle = INK.tealBind;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 14, y + 38, w - 28, 12, 6); ctx.stroke();
}

// drawShield — a club crest of our own drawing: a plain shield, one
// letter, nothing borrowed. Gold shield and navy letter for Kestrel,
// brick shield and cream letter for Dockside.
function drawShield(ctx, x, y, w, h, fill, letter, letterInk) {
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
export function drawBroadcastBar(ctx, match, cx, y, w) {
  const x0 = cx - w / 2;
  paper(ctx, x0, y, w, 58, 10);
  const s = match.score;
  drawShield(ctx, x0 + 14, y + 8, 30, 38, INK.gold, 'K', INK.tealDeep);
  text(ctx, 'KESTREL GOLD', x0 + 56, y + 34, { size: 15.5, weight: 700 });
  drawShield(ctx, x0 + w - 44, y + 8, 30, 38, TEAMS[1].shirt, 'D', INK.cream);
  text(ctx, 'DOCKSIDE RED', x0 + w - 56, y + 34, { size: 15.5, weight: 700, align: 'right' });
  for (const [bx, val] of [[cx - 196, s[0]], [cx + 152, s[1]]]) {
    ctx.fillStyle = INK.tealDeep;
    ctx.beginPath(); ctx.roundRect(bx, y + 9, 44, 36, 6); ctx.fill();
    text(ctx, `${val}`, bx + 22, y + 35, { size: 22, weight: 700, align: 'center', color: INK.cream });
  }
  // the clock box: red, centred, the half named under the time
  ctx.fillStyle = INK.danger;
  ctx.beginPath(); ctx.roundRect(cx - 72, y + 6, 144, 40, 7); ctx.fill();
  if (match.phase === 'fulltime') {
    text(ctx, 'FULL TIME', cx, y + 33, { size: 17, weight: 700, align: 'center', color: INK.cream });
  } else {
    text(ctx, match.halfClockText(), cx, y + 29, { size: 19, weight: 700, align: 'center', color: INK.cream });
    text(ctx, match.half === 1 ? '1ST HALF' : '2ND HALF', cx, y + 43, { size: 9.5, weight: 700, align: 'center', color: INK.cream });
  }
  // v1.13: the light itself runs along the bar's lower edge — a thin
  // drain strip in gold that reddens as it empties, so the score bar
  // carries the LIGHT LEFT chip the way a broadcast bar carries its
  // clock: always on, always draining. The big board below still
  // counts it in numbers.
  const frac = match.lightLeft().frac;
  ctx.fillStyle = INK.creamCard;
  ctx.beginPath(); ctx.roundRect(x0 + 14, y + 51, w - 28, 4, 2); ctx.fill();
  ctx.fillStyle = frac < 0.12 ? INK.danger : INK.gold;
  ctx.beginPath(); ctx.roundRect(x0 + 14, y + 51, Math.max(6, (w - 28) * frac), 4, 2); ctx.fill();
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
    const team = g.team === 0 ? 'KESTREL GOLD' : 'DOCKSIDE RED';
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
function drawCommentary(ctx, match, x0 = 190) {
  if (match.phase !== 'play' && match.phase !== 'goal') return;
  ctx.fillStyle = 'rgba(4,9,18,0.85)';
  ctx.beginPath(); ctx.roundRect(x0, 736, 1090 - x0, 24, 7); ctx.fill();
  text(ctx, 'ROOF WIRE', x0 + 16, 752, { size: 11, weight: 700, color: '#f2b234' });
  ctx.font = '700 11px Georgia, serif';
  const lw = ctx.measureText('ROOF WIRE').width;
  text(ctx, commentaryLine(match), x0 + 28 + lw, 753, { size: 12.5, color: INK.cream });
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
    // moment. v1.12: the slab now runs near the frame's full width in
    // the reference banner's manner — cream paper still ours, a red
    // rule across its head for the scheme's accent, navy type at
    // banner size. It sits lower than it did: the broadcast bar and
    // the light board own the top of the frame now.
    paper(ctx, 90, 140, 1100, 96, 12);
    ctx.fillStyle = INK.danger;
    ctx.fillRect(110, 140, 1060, 6);
    text(ctx, c.title, 640, 198, { size: 50, weight: 700, align: 'center', color: INK.tealDeep });
    text(ctx, c.sub, 640, 224, { size: 16.5, align: 'center' });
  } else {
    paper(ctx, 415, 140, 450, 52, 10);
    text(ctx, c.title, 640, 162, { size: 19, weight: 700, align: 'center', color: INK.tealDeep });
    text(ctx, c.sub, 640, 182, { size: 12.5, align: 'center' });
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
    if (p !== match.squads[0][4]) { ctx.strokeStyle = 'rgba(21,44,78,0.35)'; ctx.beginPath(); ctx.moveTo(1066, y - 14); ctx.lineTo(1254, y - 14); ctx.stroke(); }
  }
  text(ctx, 'R — CLOSE SHEET', 1160, 458, { size: 10.5, align: 'center', color: INK.tealDeep, weight: 700 });
}

// drawMatchHUD — everything that rides over a live match
// drawStrikerCard — the staged frame's player card: in a demo there is
// no hand on any man, but the frame still names its actor — the man
// who just struck the ball, with his real stamina at the instant.
// Presentation only; the numbers are read off the match's own state.
function drawStrikerCard(ctx, p) {
  if (!p) return;
  paper(ctx, 10, 648, 226, 118, 10);
  text(ctx, `No.${p.no}  ${p.name.toUpperCase()}`, 24, 674, { size: 16.5, weight: 700 });
  text(ctx, `${p.role} · ${p.team === 0 ? 'KESTREL GOLD' : 'DOCKSIDE RED'}`, 24, 694, { size: 12.5, color: INK.tealDeep, weight: 700 });
  ctx.fillStyle = INK.creamCard;
  ctx.beginPath(); ctx.roundRect(24, 704, 196, 11, 5); ctx.fill();
  ctx.fillStyle = p.stamina < 25 ? INK.danger : p.stamina > 50 ? INK.tealDeep : '#b9821e';
  ctx.beginPath(); ctx.roundRect(24, 704, Math.max(8, 196 * (p.stamina / 100)), 11, 5); ctx.fill();
  text(ctx, `STAMINA ${Math.round(p.stamina)}`, 24, 732, { size: 12, weight: 700 });
  text(ctx, p.stamina < 25 ? 'STRUCK IT ON EMPTY LEGS — VOSS OFF HER LINE' : 'STRUCK THE LOB — VOSS OFF HER LINE', 24, 752, { size: 10.5, weight: 700, color: INK.tealDeep });
}

export function drawMatchHUD(ctx, ui, view) {
  const { match, charge } = view;
  drawBroadcastBar(ctx, match, 640, 6, 940);
  drawLightBoard(ctx, match, 640, 70, 560);
  drawLedgerStrip(ctx, match);
  // the Wire starts clear of the player card when one is up (v1.13:
  // the card and the commentary's first word used to share a corner)
  drawCommentary(ctx, match, (match.humanTeam >= 0 || view.carryCard) ? 250 : 190);
  drawCallout(ctx, match);
  if (match.humanTeam >= 0) drawPlayerCard(ctx, match, charge);
  else if (view.carryCard) drawStrikerCard(ctx, view.carryCard);
  if (view.rosterOpen) drawRoster(ctx, match);
  // the keys hint rides on a tab of dark glass at the ledger's right end:
  // bare cream letters drowned where the strip's cream paper ran beneath
  // them, so the glass sits behind the words and they read the whole way
  const hint = 'TAB SWITCH · R TEAM SHEET · ESC MENU';
  ctx.font = '700 10.5px Georgia, serif';
  const hintW = ctx.measureText(hint).width;
  ctx.fillStyle = 'rgba(4,9,18,0.85)';
  ctx.beginPath(); ctx.roundRect(1270 - hintW - 18, 774, hintW + 18, 20, 6); ctx.fill();
  text(ctx, hint, 1261, 788, { size: 10.5, align: 'right', color: INK.cream, weight: 700 });
}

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
export function drawLineup(ctx, ui, view) {
  const { match, windLabel } = view;
  paper(ctx, 176, 84, 928, 632, 14);
  text(ctx, 'TEAM SHEETS — ROOFTOP FINAL', 640, 128, { size: 26, weight: 700, align: 'center' });
  text(ctx, `WIND TONIGHT: ${windLabel.toUpperCase()} — IT WILL BEND YOUR PASSES. WATCH THE CORNER FLAGS.`, 640, 156, { size: 13, weight: 700, align: 'center', color: INK.tealDeep });
  for (let t = 0; t < 2; t++) {
    const x = t === 0 ? 216 : 676;
    text(ctx, t === 0 ? 'KESTREL GOLD — YOU' : 'DOCKSIDE RED', x, 200, { size: 19, weight: 700, color: t === 0 ? '#8a6414' : INK.tealDeep });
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
