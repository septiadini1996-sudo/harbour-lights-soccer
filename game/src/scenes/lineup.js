// lineup.js — the team sheets read before kick-off, and the four
// short lessons.

import { INK, TEAMS } from '../engine/config.js';
import { paper, text, wrapText } from '../art/primitives.js';

// drawLineup — the team sheets of the fixture about to be played:
// the two clubs of the tie, the round it belongs to, and the side
// the player holds marked as theirs
export function drawLineup(ctx, ui, view) {
  const { squads, homeClub, awayClub, roundLabel, playerClub, windLabel } = view;
  paper(ctx, 176, 84, 928, 632, 14);
  text(ctx, `TEAM SHEETS — ${roundLabel ?? 'ROOFTOP FINAL'}`, 640, 128, { size: 26, weight: 700, align: 'center' });
  text(ctx, `WIND TONIGHT: ${windLabel.toUpperCase()} — IT WILL BEND YOUR PASSES. WATCH THE CORNER FLAGS.`, 640, 156, { size: 13, weight: 700, align: 'center', color: INK.tealDeep });
  const clubs = [homeClub ?? 0, awayClub ?? 1];
  for (let t = 0; t < 2; t++) {
    const club = TEAMS[clubs[t]];
    const x = t === 0 ? 216 : 676;
    const mine = clubs[t] === playerClub;
    text(ctx, `${club.name}${mine ? ' — YOU' : ''}`, x, 200, { size: 19, weight: 700, color: mine ? '#8a6414' : INK.tealDeep });
    let y = 238;
    for (const p of squads[t]) {
      ctx.fillStyle = p.isKeeper ? club.keeperShirt : club.shirt;
      ctx.strokeStyle = INK.tealDeep; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(x, y - 17, 30, 24, 4); ctx.fill(); ctx.stroke();
      text(ctx, `${p.no}`, x + 15, y, { size: 14, weight: 700, align: 'center', color: p.isKeeper ? '#f6f0e2' : club.ink });
      text(ctx, p.name, x + 42, y, { size: 16.5, weight: p.voss ? 700 : 400 });
      text(ctx, p.role, x + 42, y + 19, { size: 11.5, color: INK.tealDeep, weight: 700 });
      if (p.voss) text(ctx, '★ CAPTAIN — SHE NEVER MOVES FIRST', x + 42, y + 38, { size: 11.5, weight: 700, color: INK.danger });
      y += 56;
    }
  }
  ctx.strokeStyle = INK.tealBind; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(216, 540); ctx.lineTo(1064, 540); ctx.stroke();
  text(ctx, 'FIRST TO SHAPE A MOVE PAST THEIR KEEPER TAKES THE ROOF.', 640, 574, { size: 14.5, weight: 700, align: 'center' });
  ui.button(ctx, 'kickoff', 440, 596, 400, 56, 'KICK OFF', { primary: true, size: 21 });
  ui.button(ctx, 'back', 216, 606, 120, 40, 'BACK');
}

// drawHowTo — five short lessons, each one a system the screenshots show
export function drawHowTo(ctx, ui, view) {
  void view;
  paper(ctx, 240, 96, 800, 608, 14);
  text(ctx, 'HOW TO PLAY', 640, 146, { size: 28, weight: 700, align: 'center' });
  const blocks = [
    ['MOVE & PASS', 'WASD or the left stick moves your man; the ring in your club\u2019s colours is yours. J passes to the best team-mate in your facing, K plays the through ball ahead of a runner, TAB hands your hands to the man nearest the ball. A pass leads its runner — time it.'],
    ['THE GOLDEN TRIANGLE', 'Chain three passes from three different men, no touch by the other side, and the golden triangle lights on the pitch: 12 stamina back for the whole side, and your next struck shot becomes the harbour bend, riding the wind 2.2 times harder. A tackle, a catch or a restart kills the chain.'],
    ['SCORE PAST VOSS', 'Hold L to charge a shot and release to strike it rising. I lobs: the chip climbs over Maren Voss, who catches everything below z 2.2 and reads shots 0.22s early. From distance against a keeper off her line, the lob is the honest answer.'],
    ['THE WIND', 'Calm, Breezy or Gusty, veering up to 35° as the half turns. An airborne ball takes the full bend, a ground pass a third of it. The corner flags lean with it and the compass under the score tells the truth — aim off and let it come back.'],
    ['STAMINA & TACTICS', 'Sprinting drains 14 a second and tired legs run at 62%. The tactic card comes at half time and once more when your side is spent: Press High hunts in packs and pays for it, Hold Shape banks the legs back, All-Out Attack throws everyone forward.'],
  ];
  let y = 176;
  for (const [head, body] of blocks) {
    text(ctx, head, 280, y, { size: 16, weight: 700, color: INK.tealDeep });
    y = wrapText(ctx, body, 280, y + 22, 720, 18.5, { size: 13.5 }) + 10;
  }
  ui.button(ctx, 'close-howto', 520, 648, 240, 46, 'BACK TO MENU', { primary: true });
}
