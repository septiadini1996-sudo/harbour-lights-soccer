// players.js — the ten footballers: kit, number, home station, and the stamina
// economy that decides how fast each man can still move late in the half.

import {
  PLAYER_SPEED, SPRINT_MULT, SPEED_FLOOR, STAMINA_SPRINT, STAMINA_PRESS,
  STAMINA_RUN, STAMINA_RECOVER, TEAMS, SHAPE_POINTS, PITCH_W, clamp,
} from '../engine/config.js';

export class Player {
  constructor(team, def) {
    this.team = team;               // the side of the pitch: 0 home, 1 away
    this.club = def.club ?? team;   // index into TEAMS — the club he plays for
    this.no = def.no;
    this.role = def.role;
    this.name = def.name;
    this.captain = !!def.captain;
    this.voss = !!def.voss;
    this.homeX = def.home[0];
    this.homeY = def.home[1];
    this.x = this.homeX; this.y = this.homeY;
    this.vx = 0; this.vy = 0;
    this.face = team === 0 ? 0 : Math.PI;   // radians; Gold face right, Dockside left
    this.stamina = 100;
    this.state = 'idle';            // idle | run | sprint | press | dive | celebrate | hold
    this.diveT = 0;                 // seconds left in a keeper's dive
    this.diveDir = 0;
    this.tackleCool = 0;
    this.holdBallT = 0;             // a keeper holding the ball before he distributes
    this.goals = 0;
    this.runPhase = Math.random() * Math.PI * 2; // leg-swing phase for the drawing
  }

  get isKeeper() { return this.role === 'GK'; }

  // topSpeed — stamina made visible: a drained man keeps only the floor share
  topSpeed() {
    const share = SPEED_FLOOR + (1 - SPEED_FLOOR) * (this.stamina / 100);
    return PLAYER_SPEED * share * (this.state === 'sprint' || this.state === 'press' ? SPRINT_MULT : 1);
  }

  // moveToward — steer at a point, arriving softly; returns the distance left
  moveToward(tx, ty, dt, effort) {
    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.05) { this.vx = 0; this.vy = 0; return 0; }
    const want = this.topSpeed() * (effort ?? 1);
    const step = Math.min(d, want * dt);
    this.vx = dx / d * (step / dt);
    this.vy = dy / d * (step / dt);
    this.x += dx / d * step;
    this.y += dy / d * step;
    // the roof's safety fence is the last defender: nobody leaves the pitch
    this.x = clamp(this.x, -1, 106);
    this.y = clamp(this.y, 0.5, 67.5);
    this.face = Math.atan2(dy, dx);
    this.runPhase += dt * (4 + want * 0.55);
    return d - step;
  }

  // drainStamina — the economy: sprinting and pressing burn, standing restores
  drainStamina(dt, drainMult) {
    let rate = 0;
    if (this.state === 'sprint') rate = -STAMINA_SPRINT;
    else if (this.state === 'press') rate = -STAMINA_PRESS;
    else if (this.state === 'run') rate = -STAMINA_RUN;
    else rate = STAMINA_RECOVER;
    if (rate < 0) rate *= (drainMult ?? 1);
    this.stamina = clamp(this.stamina + rate * dt, 0, 100);
  }

  resetToHome() {
    this.x = this.homeX; this.y = this.homeY;
    this.vx = 0; this.vy = 0;
    this.state = 'idle';
    this.face = this.team === 0 ? 0 : Math.PI;
  }
}

// makeSquads — the two sides of a fixture, fresh legs, in the shirts
// config.js deals their clubs. Every club fields the canonical shape;
// the away side is the home shape mirrored, so the default fixture —
// Kestrel Gold at home to Dockside Red — stands every man exactly
// where the two-club game always stood him.
const SHAPE_NOS = [1, 4, 5, 8, 9];
const SHAPE_ROLES = ['GK', 'DF', 'DF', 'MID', 'FWD'];

function squadFor(clubIdx, side) {
  const club = TEAMS[clubIdx];
  return SHAPE_NOS.map((no, i) => {
    const [hx, hy] = SHAPE_POINTS[i];
    const home = side === 0 ? [hx, hy] : [PITCH_W - hx, hy];
    return new Player(side, {
      no, role: SHAPE_ROLES[i], name: club.names[i], home, club: clubIdx,
      captain: club.captainIdx === i, voss: club.vossIdx === i,
    });
  });
}

export function makeSquads(homeIdx = 0, awayIdx = 1) {
  return [squadFor(homeIdx, 0), squadFor(awayIdx, 1)];
}
