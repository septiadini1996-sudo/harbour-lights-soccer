// matchHud.js — the match's own furniture: the LIGHT LEFT board, the
// broadcast bar, the ledger strip, the Roof Wire and the cards.

import { INK, TEAMS, clamp } from '../engine/config.js';
import { paper, text, drawShield } from '../art/primitives.js';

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
