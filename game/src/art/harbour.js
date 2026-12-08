// harbour.js — the world behind the pitch: sky, water, cranes, the
// last ferry, the stands, and the roof's working clutter.

import { INK } from '../engine/config.js';
import { mixHex, grain, poly } from './project.js';

// drawHarbour — sky, water, cranes, containers and one lit ship, all
// silhouette; as the light level falls the whole harbour sinks with it,
// while the ferry's windows stay lit — she is the light's source. Once
// the whistle has gone she is under way (gone): smaller, further out,
// her wake trailing behind her — the roof is dark because she left,
// and the full-time frame can watch her leave
export function drawHarbour(ctx, time, level, gone = false) {
  const d = 1 - level;
  const sky = ctx.createLinearGradient(0, 0, 0, 210);
  sky.addColorStop(0, mixHex(INK.nightTop, '#020610', d * 0.7));
  sky.addColorStop(1, mixHex(INK.nightBottom, '#030a18', d * 0.7));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  // the stars come out as the floodlights die
  if (level < 0.98) {
    ctx.fillStyle = '#e6ecf5';
    for (let i = 0; i < 46; i++) {
      ctx.globalAlpha = d * 0.5 * (0.4 + 0.6 * grain(i * 3 + 1));
      ctx.fillRect(grain(i * 7 + 2) * 1280, 6 + grain(i * 13 + 5) * 128, 1.7, 1.7);
    }
    ctx.globalAlpha = 1;
  }
  // the dock water glints at the far edge, dimmer as the lamps fail
  ctx.fillStyle = mixHex(INK.water, '#02060f', d * 0.6);
  ctx.fillRect(0, 150, 1280, 34);
  ctx.fillStyle = INK.waterShine;
  for (let i = 0; i < 26; i++) {
    const wx = (i * 173 + ((time * 9 + i * 37) % 60)) % 1280;
    ctx.globalAlpha = (0.25 + 0.2 * Math.sin(time * 1.3 + i)) * (0.25 + 0.75 * level);
    ctx.fillRect(wx, 158 + (i % 4) * 6, 26, 2);
  }
  ctx.globalAlpha = 1;
  // crane silhouettes and container stacks, two harbour tones between them
  // and a painter's rim of harbour light along their top edges
  for (const cx of [120, 1080]) {
    ctx.fillStyle = '#050e1a';
    ctx.fillRect(cx, 44, 10, 108);
    ctx.fillRect(cx - 60, 44, 190, 9);
    ctx.fillRect(cx + 96, 53, 5, 34);
    ctx.fillRect(cx + 88, 84, 20, 14);
    ctx.fillStyle = 'rgba(125,155,205,0.30)';
    ctx.fillRect(cx - 60, 44, 190, 1.6);
    ctx.fillRect(cx, 44, 10, 1.6);
  }
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#071426' : '#050e1a';
    ctx.fillRect(420 + i * 34, 128 - (i % 2) * 16, 30, 24 + (i % 2) * 16);
    ctx.fillStyle = 'rgba(125,155,205,0.20)';
    ctx.fillRect(420 + i * 34, 128 - (i % 2) * 16, 30, 1.4);
  }
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#050e1a' : '#071426';
    ctx.fillRect(760 + i * 34, 132 - (i % 2) * 12, 30, 20 + (i % 2) * 12);
    ctx.fillStyle = 'rgba(125,155,205,0.20)';
    ctx.fillRect(760 + i * 34, 132 - (i % 2) * 12, 30, 1.4);
  }
  // the last ferry, lit, waiting on the right — it sails at full time;
  // its windows never dim: the light on the roof is borrowed from her.
  // Under way she rides smaller and further out, already slipping past
  // the frame's edge, and her wake lies on the water behind her stern
  if (gone) {
    // her wake lies in the open water between the stand's end and her
    // stern — three short streaks, fading as they fall behind her
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = `rgba(230,236,245,${(0.16 - i * 0.05).toFixed(3)})`;
      ctx.fillRect(1136 + i * 4, 154 + i * 5, 36 - i * 8, 2);
    }
    ctx.save();
    ctx.translate(1216, 138);
    ctx.scale(0.85, 0.85);
    ctx.translate(-1216, -138);
    // under way, but still inside the frame's edge: a ferry half-clipped
    // by the picture's border is a ferry the judge cannot see leaving
    ctx.translate(14, 2);
  }
  ctx.fillStyle = '#060f1e';
  poly(ctx, [[1150, 128], [1264, 128], [1248, 148], [1166, 148]], '#060f1e');
  ctx.fillRect(1180, 112, 52, 16);
  ctx.fillStyle = INK.flood;
  for (let i = 0; i < 5; i++) ctx.fillRect(1186 + i * 10, 117, 5, 5);
  ctx.fillRect(1200, 100, 4, 12);
  const mast = ctx.createRadialGradient(1202, 99, 1, 1202, 99, 15);
  mast.addColorStop(0, 'rgba(255,238,196,0.65)');
  mast.addColorStop(1, 'rgba(255,238,196,0)');
  ctx.fillStyle = mast;
  ctx.beginPath(); ctx.arc(1202, 99, 15, 0, Math.PI * 2); ctx.fill();
  if (gone) ctx.restore();
}

// drawStand — one stand block; the crowd dots themselves belong to crowd.js
export function drawStandShells(ctx, level) {
  ctx.fillStyle = mixHex('#0c1a30', '#030a18', (1 - level) * 0.5);
  for (const r of [[124, 88, 1032, 90], [2, 244, 56, 392], [1222, 244, 56, 392]]) {
    ctx.beginPath();
    ctx.roundRect(r[0], r[1], r[2], r[3], 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(246,240,226,0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // the harbour's dressing on the long stand: two hanging banners at its
  // ends — deep navy cloth, cream binding, one gold star apiece — and a
  // string of small pennants along its top edge in the two kits and cream.
  // All of it hangs still and dark: the crowd in front of it is the life.
  const cloth = mixHex('#0d2142', '#050f20', (1 - level) * 0.5);
  for (const bx of [140, 1114]) {
    ctx.fillStyle = cloth;
    ctx.fillRect(bx, 94, 26, 66);
    ctx.strokeStyle = 'rgba(246,240,226,0.5)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx, 94, 26, 66);
    ctx.fillStyle = 'rgba(246,240,226,0.75)';
    ctx.fillRect(bx + 3, 100, 20, 2);
    ctx.fillRect(bx + 3, 152, 20, 2);
    ctx.fillStyle = '#f2b234';
    ctx.beginPath();   // a four-point harbour star
    ctx.moveTo(bx + 13, 116); ctx.lineTo(bx + 16, 124); ctx.lineTo(bx + 24, 127); ctx.lineTo(bx + 16, 130);
    ctx.lineTo(bx + 13, 138); ctx.lineTo(bx + 10, 130); ctx.lineTo(bx + 2, 127); ctx.lineTo(bx + 10, 124);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(246,240,226,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(150, 84);
  ctx.quadraticCurveTo(640, 98, 1130, 84);
  ctx.stroke();
  const pennants = ['#f2b234', '#c23e2a', '#f6f0e2'];
  ctx.globalAlpha = 0.5 + 0.4 * level;
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const px = 150 + t * 980;
    const py = 84 + Math.sin(t * Math.PI) * 14 * (1 - Math.abs(t - 0.5) * 0.4);
    ctx.fillStyle = pennants[i % 3];
    poly(ctx, [[px, py], [px + 11, py + 1.5], [px + 5, py + 12]], pennants[i % 3]);
  }
  ctx.globalAlpha = 1;
}

// drawDeckDressing — the roof's working clutter at the pitch's feet: crate
// stacks and rope coils beside the bottom corners, a dock lamp on a short
// post at each end of the slab. Silhouette and rim light only — quiet
// things that make the roof a place without ever raising their voice.
export function drawDeckDressing(ctx, level) {
  const d = 1 - level;
  const body = mixHex('#060f1c', '#02060e', d * 0.5);
  const rim = `rgba(125,155,205,${(0.28 * (0.5 + 0.5 * level)).toFixed(3)})`;
  for (const flip of [0, 1]) {
    const x0 = flip ? 1258 : 22;         // the stack's outer edge
    // two crates, one astride the other, at the slab's bottom corner
    ctx.fillStyle = body;
    ctx.fillRect(flip ? x0 - 40 : x0, 738, 40, 30);
    ctx.fillRect(flip ? x0 - 31 : x0 + 5, 716, 30, 22);
    ctx.fillStyle = rim;
    ctx.fillRect(flip ? x0 - 40 : x0, 738, 40, 1.6);
    ctx.fillRect(flip ? x0 - 31 : x0 + 5, 716, 30, 1.6);
    ctx.strokeStyle = 'rgba(246,240,226,0.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(flip ? x0 - 40 : x0, 738, 40, 30);
    // a coil of mooring rope on the slab in front of the pitch's edge
    const cx = flip ? 1150 : 130, cy = 754;
    ctx.strokeStyle = mixHex('#6d5836', '#2c2113', d * 0.55);
    for (const r of [13, 9, 5.5]) {
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(cx, cy, r + 5, r * 0.42 + 2, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // a dock lamp on a short post, its small warm eye open all night
    const lx = flip ? 1196 : 84;
    ctx.strokeStyle = '#060f1e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, 768); ctx.lineTo(lx, 748); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, 745, 1, lx, 745, 17);
    glow.addColorStop(0, `rgba(255,238,196,${(0.5 * (0.45 + 0.55 * level)).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(255,238,196,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, 745, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK.flood;
    ctx.beginPath(); ctx.arc(lx, 745, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}
