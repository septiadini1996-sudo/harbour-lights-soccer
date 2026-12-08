// wind.js — the harbour wind: one vector for the whole match that veers up to
// ±35° every twenty seconds or so, throws gusts, and bends any ball it can
// reach — a flying ball fully, a rolling ball by a third.

import { WIND_BANDS, WIND_MAX_VEER, WIND_SHIFT_SECONDS, WIND_AIRBORNE, WIND_GROUND, createRng } from './config.js';

export class HarbourWind {
  constructor(bandKey, seed) {
    const band = WIND_BANDS[bandKey] || WIND_BANDS.breezy;
    this.bandKey = WIND_BANDS[bandKey] ? bandKey : 'breezy';
    this.band = band;
    this.rng = createRng(seed * 7919 + 13);
    // the base direction is picked at kick-off: mostly across the pitch, so it
    // visibly bends passes rather than only hurrying or holding them
    this.angle = (this.rng() * 70 - 35) * Math.PI / 180 + (this.rng() < 0.5 ? 0 : Math.PI);
    this.strength = band.min + this.rng() * (band.max - band.min);
    this.shiftIn = WIND_SHIFT_SECONDS * (0.7 + this.rng() * 0.6);
    this.gustT = 0;          // seconds of gust left
    this.gustEvery = 14 + this.rng() * 10;
    this.justGusted = false; // the match reads this to raise the callout card
  }

  get x() { return Math.cos(this.angle); }
  get y() { return Math.sin(this.angle); }

  // driftWord — the callout's plain word for where passes are drifting on screen
  driftWord() {
    if (this.strength < 1.5) return 'SETTLED';
    return this.x >= 0 ? 'DRIFTING STARBOARD' : 'DRIFTING TO PORT';
  }

  update(dt) {
    this.justGusted = false;
    this.shiftIn -= dt;
    if (this.shiftIn <= 0) {
      const veer = (this.rng() * 2 - 1) * WIND_MAX_VEER * Math.PI / 180;
      this.angle += veer;
      const b = this.band;
      this.strength = Math.min(b.max + 3, Math.max(b.min, this.strength + (this.rng() * 2 - 1) * 2.5));
      this.shiftIn = WIND_SHIFT_SECONDS * (0.7 + this.rng() * 0.6);
    }
    if (this.gustT > 0) {
      this.gustT -= dt;
    } else {
      this.gustEvery -= dt;
      if (this.gustEvery <= 0 && this.band.max >= 5) {
        this.gustT = 2.2 + this.rng() * 1.6;
        this.gustEvery = 15 + this.rng() * 12;
        this.justGusted = true;
      }
    }
  }

  // power — the acceleration the wind is applying right now, gusts included
  power() {
    return this.strength * (this.gustT > 0 ? 1.6 : 1.0);
  }

  // bend — accelerate a ball: full strength while it flies, a third on the ground
  bend(ball, dt) {
    const reach = ball.z > 0.05 ? WIND_AIRBORNE : WIND_GROUND;
    const p = this.power() * reach;
    ball.vx += this.x * p * dt;
    ball.vy += this.y * p * dt;
  }
}
