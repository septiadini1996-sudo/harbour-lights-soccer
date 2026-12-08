// input.js — hands: WASD and arrows, J/K/L/I for the verbs, Shift to sprint,
// Tab to switch, R for the team sheet; a mouse click passes toward the click;
// and on the iPad a thumb stick on the left with the verbs as round buttons.

import { projectInverse } from '../art/project.js';

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export class Input {
  constructor(canvas, ui, onAction) {
    this.canvas = canvas;
    this.ui = ui;
    this.onAction = onAction;
    this.keys = new Set();
    this.queue = [];            // edge-triggered verbs: pass, through, lob, switch, roster, escape
    this.shootPower = null;     // set once, on release of the shot key
    this.mouseAim = null;       // a click-to-pass target in pitch units
    this.chargeStart = null;
    this.touchMode = false;
    this.touchHeld = new Set(); // touch button ids currently down
    this.stick = { active: false, id: null, dx: 0, dy: 0 };
    this.inMatch = false;       // main says whether clicks mean passes

    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    canvas.addEventListener('mousedown', (e) => this.onPointer(e.clientX, e.clientY, 'down'));
    canvas.addEventListener('touchstart', (e) => this.onTouch(e, 'start'), { passive: false });
    canvas.addEventListener('touchmove', (e) => this.onTouch(e, 'move'), { passive: false });
    canvas.addEventListener('touchend', (e) => this.onTouch(e, 'end'), { passive: false });
    canvas.addEventListener('touchcancel', (e) => this.onTouch(e, 'end'), { passive: false });
  }

  toCanvas(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * 1280, y: ((clientY - r.top) / r.height) * 800 };
  }

  onKey(e, down) {
    if (e.code === 'Tab') e.preventDefault();
    if (down && !e.repeat) {
      if (e.code === 'KeyJ') this.queue.push('pass');
      if (e.code === 'KeyK') this.queue.push('through');
      if (e.code === 'KeyI') this.queue.push('lob');
      if (e.code === 'Tab' || e.code === 'KeyQ') this.queue.push('switch');
      if (e.code === 'KeyR') this.queue.push('roster');
      if (e.code === 'Escape') this.queue.push('escape');
      if (e.code === 'KeyL') this.chargeStart = performance.now();
    }
    if (!down && e.code === 'KeyL' && this.chargeStart !== null) {
      this.shootPower = Math.min(1, (performance.now() - this.chargeStart) / 700);
      this.chargeStart = null;
    }
    if (down) this.keys.add(e.code); else this.keys.delete(e.code);
  }

  moveVec() {
    let x = 0, y = 0;
    for (const code of this.keys) {
      const v = MOVE_KEYS[code];
      if (v) { x += v[0]; y += v[1]; }
    }
    if (this.stick.active && (Math.abs(this.stick.dx) > 0.15 || Math.abs(this.stick.dy) > 0.15)) {
      x = this.stick.dx; y = this.stick.dy;
    }
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    return { x, y };
  }

  sprintHeld() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchHeld.has('t-sprint'); }
  pressHeld() { return this.keys.has('KeyJ') || this.touchHeld.has('t-pass'); }
  chargeFraction() {
    if (this.chargeStart === null) return null;
    return Math.min(1, (performance.now() - this.chargeStart) / 700);
  }

  onPointer(clientX, clientY, kind) {
    const { x, y } = this.toCanvas(clientX, clientY);
    const hit = this.ui.hit(x, y);
    if (hit) { if (kind === 'down') this.onAction(hit); return; }
    if (kind === 'down' && this.inMatch) {
      const p = projectInverse(x, y);
      this.mouseAim = { x: p.x, y: p.y };
      this.queue.push('pass');
    }
  }

  onTouch(e, kind) {
    e.preventDefault();
    this.touchMode = true;
    for (const t of e.changedTouches) {
      const { x, y } = this.toCanvas(t.clientX, t.clientY);
      if (kind === 'start') {
        const hit = this.ui.hit(x, y);
        if (hit && hit.startsWith('t-')) {
          this.touchHeld.add(hit);
          if (hit === 't-pass') this.queue.push('pass');
          if (hit === 't-lob') this.queue.push('lob');
          if (hit === 't-switch') this.queue.push('switch');
          if (hit === 't-shoot') this.chargeStart = performance.now();
        } else if (hit) {
          this.onAction(hit);
        } else if (x < 320 && y > 460) {
          this.stick.active = true;
          this.stick.id = t.identifier;
          this.updateStick(x, y);
        } else if (this.inMatch) {
          const p = projectInverse(x, y);
          this.mouseAim = { x: p.x, y: p.y };
          this.queue.push('pass');
        }
      } else if (kind === 'move') {
        if (this.stick.active && t.identifier === this.stick.id) this.updateStick(x, y);
      } else {
        if (t.identifier === this.stick.id) { this.stick.active = false; this.stick.dx = 0; this.stick.dy = 0; }
        // release of any touch clears held buttons it may have owned
        for (const id of [...this.touchHeld]) {
          if (id === 't-shoot' && this.chargeStart !== null) {
            this.shootPower = Math.min(1, (performance.now() - this.chargeStart) / 700);
            this.chargeStart = null;
          }
          this.touchHeld.delete(id);
        }
      }
    }
  }

  updateStick(x, y) {
    let dx = (x - 110) / 44, dy = (y - 660) / 44;
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    this.stick.dx = dx; this.stick.dy = dy;
  }

  // buildIntent — the continuous orders main hands the match each tick
  buildIntent() {
    const mv = this.moveVec();
    const intent = {
      mx: mv.x, my: mv.y,
      sprint: this.sprintHeld(),
      pressHold: this.pressHeld(),
      pass: false, through: false, lob: false,
      shootPower: this.shootPower,
      aimX: undefined, aimY: undefined,
    };
    this.shootPower = null;
    for (const verb of this.queue.splice(0)) {
      if (verb === 'pass') intent.pass = true;
      if (verb === 'through') intent.through = true;
      if (verb === 'lob') intent.lob = true;
      if (verb === 'switch') intent.wantSwitch = true;
      if (verb === 'roster') intent.wantRoster = true;
      if (verb === 'escape') intent.wantEscape = true;
    }
    if (this.mouseAim) {
      intent.aimX = this.mouseAim.x;
      intent.aimY = this.mouseAim.y;
      this.mouseAim = null;
    }
    return intent;
  }
}
