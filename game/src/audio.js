// audio.js — every sound is synthesised with WebAudio: boot thumps, the
// referee's whistle, and the crowd's swell when a goal goes in. No audio
// files, nothing to load, silent until the first human gesture unlocks it.

export class HarbourAudio {
  constructor() {
    this.ctx = null;
    this.crowdGain = null;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      // a bed of filtered noise is the crowd, breathing under the whole match
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
      const src = this.ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass'; filt.frequency.value = 620; filt.Q.value = 0.6;
      this.crowdGain = this.ctx.createGain();
      this.crowdGain.gain.value = 0.0;
      src.connect(filt).connect(this.crowdGain).connect(this.ctx.destination);
      src.start();
    } catch { this.ctx = null; }
  }

  setCrowd(level) {
    if (!this.ctx || !this.crowdGain) return;
    this.crowdGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.4);
  }

  kick(strength) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.09);
    g.gain.setValueAtTime(0.25 * (strength ?? 0.6), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.12);
  }

  whistle(blasts) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    for (let i = 0; i < blasts; i++) {
      const t = t0 + i * 0.28;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2350;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.02);
      g.gain.setValueAtTime(0.06, t + 0.16);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.24);
    }
  }

  swell() {
    if (!this.ctx || !this.crowdGain) return;
    const t = this.ctx.currentTime;
    this.crowdGain.gain.cancelScheduledValues(t);
    this.crowdGain.gain.setValueAtTime(0.34, t);
    this.crowdGain.gain.setTargetAtTime(0.10, t + 1.4, 0.9);
  }
}
