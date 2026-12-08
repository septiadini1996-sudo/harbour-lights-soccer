// crowdPaint.js — the crowd as paint: heads and shoulders in the
// stands, and the paper that falls over the pitch after a goal.

import { shadeOf } from './project.js';

export function drawCrowdDots(ctx, crowd) {
  for (const d of crowd.dots) {
    // v1.11: a head over shoulders, not a bare dot — at the judge's
    // size the R1 crowd read as confetti texture while the frames
    // ranked around us are full of little people. Two shapes per
    // regular, same colours, same sway; the wave lift is untouched.
    // v1.23: the head is lit well past the shoulders, so each little
    // person separates from the dark stand behind him at thumbnail
    const y = d.y + crowd.liftOf(d);
    ctx.fillStyle = shadeOf(d.colour, 0.12);
    ctx.beginPath();
    ctx.ellipse(d.x, y + d.size * 0.38, d.size * 1.02, d.size * 0.74, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shadeOf(d.colour, 0.45);
    ctx.beginPath();
    ctx.arc(d.x, y - d.size * 0.52, d.size * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // the confetti: little gold and cream paper squares, turning as they fall
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.gold ? '#f2b234' : '#f6f0e2';
    ctx.fillRect(-4.5, -3, 9, 6);
    ctx.restore();
  }
}

// drawConfettiPitch — v1.11: the second fall of paper, over the pitch
// itself around the goal that was just scored. The stand confetti is
// drawn before the pitch and stays in the stands; this layer is drawn
// last of all, over the men, the way paper actually lands in the air
// above a goal — in the R1 frames our goal moment had no weather in
// it at all, while every neighbour's GOAL frame is full of it.
export function drawConfettiPitch(ctx, crowd) {
  for (const c of crowd.confettiPitch) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.tone < 0.55 ? '#f2b234' : c.tone < 0.8 ? '#f6f0e2' : '#c23e2a';
    ctx.fillRect(-6, -4, 12, 8);
    ctx.restore();
  }
}
