// crowd.js — the rooftop crowd: hundreds of harbour regulars in two kits and
// cream, swaying with the game, and when the ball crosses the line a wave
// rolls through them twice while the gold paper confetti falls.

import { createRng } from '../engine/config.js';

// v1.12: the regulars dress in the new scheme — Kestrel gold, Dockside
// brick red, the cream, and one harbour steel-blue among them
const STAND_COLOURS = ['#f2b234', '#c23e2a', '#f6f0e2', '#ede7d8', '#d92b20', '#5b84c4', '#f2b234', '#c23e2a'];

export class Crowd {
  // dots are laid out by the renderer in stand rectangles; each dot keeps its
  // own sway phase so the stand never moves as one block
  constructor(seed) {
    const rng = createRng(seed * 331 + 7);
    this.dots = [];
    const stands = [
      { x: 132, y: 96, w: 1016, h: 74 },   // the long north stand
      { x: 8, y: 250, w: 44, h: 380 },     // west end
      { x: 1228, y: 250, w: 44, h: 380 },  // east end
    ];
    for (const s of stands) {
      // v1.11: the regulars stand closer together — the same three
      // stands, near twice the harbour in them (the R1 frames read as
      // texture where the field's frames read as a crowd). Spacing
      // only; the rectangles, colours and sway are the v1 crowd's own.
      const cols = Math.floor(s.w / 13.5), rows = Math.floor(s.h / 12);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          this.dots.push({
            x: s.x + 7 + c * 13.5 + rng() * 5,
            y: s.y + 8 + r * 12 + rng() * 4,
            colour: STAND_COLOURS[Math.floor(rng() * STAND_COLOURS.length)],
            phase: rng() * Math.PI * 2,
            size: 2.6 + rng() * 1.8,
          });
        }
      }
    }
    this.waveT = -1;      // seconds since the goal that started the wave; -1 = calm
    this.confetti = [];
    this.confettiPitch = [];
    this.rng = rng;
  }

  // erupt — a goal: start the wave and throw the gold paper
  erupt(ballScreenX) {
    this.waveT = 0;
    this.confetti = [];
    for (let i = 0; i < 140; i++) {
      this.confetti.push({
        x: ballScreenX + (this.rng() - 0.5) * 400,
        y: 130 + this.rng() * 130,
        vx: (this.rng() - 0.5) * 26,
        vy: 20 + this.rng() * 34,
        rot: this.rng() * Math.PI,
        vr: (this.rng() - 0.5) * 5,
        gold: this.rng() < 0.7,
      });
    }
    // v1.11: and a second fall over the pitch around the goal itself,
    // in both kits' colours and the cream — drawn over the men by the
    // renderer's last pass, so the goal frame has weather in it
    this.confettiPitch = [];
    for (let i = 0; i < 110; i++) {
      this.confettiPitch.push({
        x: ballScreenX + (this.rng() - 0.5) * 560,
        y: 235 + this.rng() * 330,
        vx: (this.rng() - 0.5) * 30,
        vy: 24 + this.rng() * 40,
        rot: this.rng() * Math.PI,
        vr: (this.rng() - 0.5) * 5,
        tone: this.rng(),
      });
    }
  }

  get waving() { return this.waveT >= 0; }

  update(dt, time) {
    if (this.waveT >= 0) {
      this.waveT += dt;
      if (this.waveT > 2.6) this.waveT = -1;
    }
    for (const c of this.confetti) {
      c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
      c.vy += 14 * dt; c.vx *= (1 - 0.6 * dt);
    }
    this.confetti = this.confetti.filter((c) => c.y < 780);
    for (const c of this.confettiPitch) {
      c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
      c.vy += 14 * dt; c.vx *= (1 - 0.6 * dt);
    }
    this.confettiPitch = this.confettiPitch.filter((c) => c.y < 790);
    this.time = time;
  }

  // liftOf — how high one dot bounces: its idle sway, or the passing wave front
  liftOf(dot) {
    let lift = Math.sin(this.time * 1.7 + dot.phase) * 2.4;
    if (this.waveT >= 0) {
      const front = (this.waveT / 2.6) * 1500 - 120;   // the wave rolls left to right, twice over
      const d = Math.abs(dot.x - (front % 1400));
      if (d < 90) lift -= Math.sin((1 - d / 90) * Math.PI * 0.5) * 17;
    }
    return lift;
  }
}
