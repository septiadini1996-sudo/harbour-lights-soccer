// ball.js — the ball: it travels, it rises, the wind bends it. Ground friction
// is exponential so a struck pass visibly runs out of legs; height (z) is a
// real arc under gravity, and the ground shadow stays behind to show it.

import { BALL_DRAG, BALL_GRAVITY, BEND_MULT, PITCH_H, PITCH_W, clamp } from '../engine/config.js';

export class Ball {
  constructor() {
    this.reset(0);
  }

  reset(kickDir) {
    this.x = PITCH_W / 2; this.y = PITCH_H / 2;
    this.vx = 0; this.vy = 0;
    this.z = 0; this.vz = 0;
    this.owner = null;        // the player dribbling it, or null while it travels
    this.intended = null;     // the teammate a pass was aimed at
    this.lastTouch = null;    // player who struck it last (goal credit, throw-ins)
    this.flightPeakZ = 0;     // highest point of the current flight (selftest reads it)
    this.flightStart = null;  // where the current strike left the boot
    this.strikeKind = 'pass'; // pass | through | shot | lob | bend | punt | dribble
  }

  // strike — send the ball toward a point at a set speed and a chosen peak height
  strike(tx, ty, speed, peakZ, kind, byPlayer) {
    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.hypot(dx, dy) || 1;
    this.vx = dx / d * speed;
    this.vy = dy / d * speed;
    // the launch climb that makes the arc top out exactly at the chosen peak
    this.vz = peakZ > 0 ? Math.sqrt(2 * BALL_GRAVITY * peakZ) : 0;
    this.z = Math.max(this.z, 0.01);
    this.owner = null;
    this.strikeKind = kind;
    this.lastTouch = byPlayer || this.lastTouch;
    this.flightPeakZ = this.z;
    this.flightStart = { x: this.x, y: this.y };
  }

  speed() { return Math.hypot(this.vx, this.vy); }

  update(dt, wind) {
    if (this.owner) {
      // glued to the owner's boot, a step ahead of him in his facing
      const o = this.owner;
      this.x = o.x + Math.cos(o.face) * 1.5;
      this.y = o.y + Math.sin(o.face) * 1.5;
      this.vx = o.vx; this.vy = o.vy;
      this.z = 0; this.vz = 0;
      return;
    }
    if (wind) {
      wind.bend(this, dt);
      // the harbour bend: a strike taken while the golden triangle
      // burned rides the same wind BEND_MULT times harder in total —
      // the extra share is the wind's own bend, applied again on top
      if (this.strikeKind === 'bend') wind.bend(this, dt * (BEND_MULT - 1));
    }
    const dragK = Math.exp(-BALL_DRAG * dt);
    this.vx *= dragK; this.vy *= dragK;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.z > 0 || this.vz > 0) {
      this.vz -= BALL_GRAVITY * dt;
      this.z += this.vz * dt;
      if (this.z > this.flightPeakZ) this.flightPeakZ = this.z;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = Math.abs(this.vz) > 3.4 ? -this.vz * 0.35 : 0; // a dead bounce, or a small one
        if (this.vz !== 0) { this.vx *= 0.82; this.vy *= 0.82; }
      }
    }
    this.x = clamp(this.x, -6, PITCH_W + 6);
    this.y = clamp(this.y, -4, PITCH_H + 4);
  }
}
