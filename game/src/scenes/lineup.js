// lineup.js — the team sheets read before kick-off, and the four
// short lessons.

import { INK, TEAMS } from '../engine/config.js';
import { paper, text, wrapText } from '../art/primitives.js';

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
