// match.js — the match itself: the clock that is also the light, two
// halves, kick-offs, the stats ledger, and the tactic cards that stop
// play twice a game and change real numbers when they are played.
// The world's tick lives beside it in matchStep.js.

import { Ball } from './ball.js';
import { HarbourWind } from '../engine/wind.js';
import { makeSquads } from './players.js';
import { updateMatch, idleWorld, afterBall, tacklesAgainst, checkLines, onGoal } from './matchStep.js';
import { strikePass, strikeShot, choosePass, nearestOf } from './ai.js';
import {
  HALF_SECONDS, GOAL_Y, PITCH_W, TACTICS, TEAMS,
  TRI_PASSES, TRI_LIT_SECONDS, TRI_STAMINA, BEND_MULT,
  createRng, clamp, dist,
} from '../engine/config.js';

function emptyStats() {
  return { passTry: 0, passDone: 0, passDist: 0, shots: 0, saves: 0, possT: 0 };
}

// one side's golden-triangle state: the distinct men who have struck
// a pass in the chain so far and the points the ball was RECEIVED at
// as each pass landed (v1.18: reception points, at the receiver's
// feet — the ball's own path — not the boots the passes left), the
// seconds the lit triangle still burns, the three points it is drawn
// through, and the afterglow that keeps it on the pitch while the
// harbour-bend strike it bought flies
function freshTriangle() {
  return { chain: 0, points: [], passers: [], lit: 0, verts: null, afterglow: 0, litCount: 0 };
}

export class Match {
  // humanTeam: the side a person plays (0 or 1), -1 for a demo (both
  // sides AI). home/away: the clubs of the fixture, by TEAMS index —
  // the default is the exhibition the game was born with.
  constructor({ seed = 1, windBand = 'breezy', humanTeam = 0, audio = null, home = 0, away = 1 } = {}) {
    this.seed = seed;
    this.rng = createRng(seed * 104729 + 5);
    this.wind = new HarbourWind(windBand, seed);
    this.humanTeam = humanTeam;
    this.audio = audio;
    this.fxGoal = null;             // main wires the crowd eruption in here
    this.ball = new Ball();
    this.clubs = [home, away];
    this.squads = makeSquads(home, away);
    this.tri = [freshTriangle(), freshTriangle()];
    this.bendShots = 0;             // harbour-bend strikes this match
    this.cupTiles = null;           // main/staging: the cup run's rounds, for the ledger
    this.tactic = [null, null];     // the TACTICS entry each side is running
    this.stats = [emptyStats(), emptyStats()];
    this.goals = [];                // {minute, no, name, team}
    this.vossSaves = 0;
    this.time = 0;
    this.frame = 0;
    this.half = 1;
    this.clockSec = 0;
    this.phase = 'play';            // play | goal | halftime | decision | fulltime
    this.phaseT = 0;
    this.lastScorer = null;         // the man idleWorld gathers his mates around
    this.celebrants = null;         // Map of mate -> gathering spot, goal window only
    this.pendingDecision = null;    // {team, reason} while a tactic card is up
    this.decisionUsed = [false, false]; // the running-on-empty card, once a half each
    this.callout = null;            // {title, sub, t, ttl}
    this.calloutCooldown = 0;
    this.lastMinuteCalled = false;
    this.emptyCalled = false;
    this.peakByKind = { shot: 0, lob: 0 };
    this.activePlayer = this.squads[0][3];
    this.humanIntent = null;
    this.kickoff(0);
    // a player holding the away side starts with their hands on their
    // own midfielder, not the home side's
    if (this.humanTeam === 1) this.activePlayer = this.squads[1][3];
  }

  club(side) { return TEAMS[this.clubs[side]]; }
  clubName(side) { return TEAMS[this.clubs[side]].name; }

  // ---- the golden triangle -------------------------------------------
  // a chain dies the moment the other side touches the ball, a tackle
  // lands, a keeper gathers, or play restarts — the hooks live in
  // matchStep.js, where those moments happen
  resetTriangle(team) {
    const t = this.tri[team];
    t.chain = 0;
    t.points = [];
    t.passers = [];
  }

  resetTriangles() { this.resetTriangle(0); this.resetTriangle(1); }

  // notePassCompleted — one more link: the pass landed with the man
  // it was aimed at, and `at` is where it landed — the ball's ground
  // point at the receiver's feet, read off the touch in matchStep.js.
  // A triangle has three points, so the chain counts DISTINCT
  // passers: a one-two between the same two men is a wall pass, not a
  // triangle — the third point has to be a third man.
  notePassCompleted(team, at, passer) {
    const t = this.tri[team];
    if (passer && !t.passers.includes(passer)) {
      t.passers.push(passer);
      t.chain = t.passers.length;
      t.points.push({ x: at.x, y: at.y });
      if (t.points.length > TRI_PASSES) t.points.shift();
    }
    if (t.chain >= TRI_PASSES && t.lit <= 0) {
      t.lit = TRI_LIT_SECONDS;
      t.verts = [...t.points];
      t.points = [];
      t.passers = [];
      t.chain = 0;
      t.litCount++;
      for (const p of this.squads[team]) p.stamina = clamp(p.stamina + TRI_STAMINA, 0, 100);
      this.raiseCallout('GOLDEN TRIANGLE',
        `${this.clubName(team)} — THREE PASSES CHAINED: THE NEXT STRIKE BENDS ×${BEND_MULT}`, 2.5, true);
    }
  }

  // kickoff — everyone home, the ball given to the kicking side's midfielder
  kickoff(team) {
    for (const squad of this.squads) for (const p of squad) { p.resetToHome(); p.diveT = 0; p.sense = []; }
    this.resetTriangles();
    this.ball.reset();
    const taker = this.squads[team][3];
    taker.x = PITCH_W / 2 - (team === 0 ? 2 : -2);
    taker.y = GOAL_Y;
    this.ball.owner = taker;
    this.ball.lastTouch = taker;
    if (this.humanTeam === team) this.activePlayer = taker;
    this.phase = 'play';
    this.phaseT = 0;
    this.celebrants = null;
  }

  elapsedMatchMinutes() { return (this.half - 1) * HALF_SECONDS + this.clockSec; }

  // lightLeft — the one counter that tells the whole game: how much of the
  // ferry-powered light is left, as a fraction and as a 90:00 clock reading
  lightLeft() {
    const left = clamp(90 - this.elapsedMatchMinutes(), 0, 90);
    const mm = Math.floor(left);
    const ss = Math.floor((left - mm) * 60);
    return { frac: left / 90, text: `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}` };
  }

  // lightLevel — the floodlights' strength, from the same clock: full
  // through the first half, then a long smooth fall as the ferry's
  // light runs out. v1.17: the fall lands just under a half, not a
  // quarter — at a quarter the second half read as gloom at the
  // judge's size. The arc's shape is untouched; floor and steepness
  // moved, nothing else.
  lightLevel() {
    const frac = this.lightLeft().frac;
    if (frac >= 0.5) return 1;
    const t = (0.5 - frac) / 0.5;   // 0 at half time, 1 at the last whistle
    return 0.45 + 0.55 * Math.pow(1 - t, 1.15);
  }

  halfClockText() {
    const m = Math.floor(this.clockSec);
    const s = Math.floor((this.clockSec - m) * 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  raiseCallout(title, sub, ttl = 2.5, force = false) {
    if (!force && this.calloutCooldown > 0 && this.callout) return;
    this.callout = { title, sub, t: 0, ttl };
    this.calloutCooldown = 3.2;
  }

  // applyTactic — a played card changes the numbers it names, at once
  applyTactic(team, id) {
    const tac = TACTICS[id];
    if (!tac) return;
    this.tactic[team] = tac;
    if (tac.recoverPlus > 0) {
      for (const p of this.squads[team]) p.stamina = clamp(p.stamina + tac.recoverPlus, 0, 100);
    }
    if (this.pendingDecision && this.pendingDecision.team === team) {
      const wasHalf = this.pendingDecision.reason === 'HALF TIME';
      this.pendingDecision = null;
      if (wasHalf) {
        this.half = 2;
        this.clockSec = 0;
        this.decisionUsed = [false, false];
        this.kickoff(1);
      } else {
        this.phase = 'play';
      }
    }
  }

  // aiPickTactic — a manager's logic for the side nobody is playing
  aiPickTactic(team) {
    const mine = this.score[team], theirs = this.score[1 - team];
    if (theirs > mine) return 'allout';
    if (mine > theirs) return 'hold';
    return this.rng() < 0.5 ? 'press' : 'hold';
  }

  get score() {
    return [this.goals.filter((g) => g.team === 0).length, this.goals.filter((g) => g.team === 1).length];
  }

  // ---- the human's hands -------------------------------------------------
  driveHuman(dt) {
    const it = this.humanIntent;
    const p = this.activePlayer;
    if (!it || !p || p.isKeeper || this.phase !== 'play') return;
    p.drivenFrame = this.frame;
    const ball = this.ball;
    const hasBall = ball.owner === p;
    const mag = Math.hypot(it.mx, it.my);
    if (mag > 0.12) {
      p.state = it.sprint ? 'sprint' : 'run';
      const tx = p.x + it.mx * 6, ty = p.y + it.my * 6;
      p.moveToward(tx, ty, dt, it.sprint ? 1 : 0.94);
      p.face = Math.atan2(it.my, it.mx);
    } else {
      p.state = 'idle';
      if (hasBall) p.face = Math.atan2((this.squads[1 - p.team][0].y) - p.y, (p.team === 0 ? PITCH_W : 0) - p.x);
    }
    if (it.pressHold && ball.owner && ball.owner.team !== p.team && !ball.owner.isKeeper) {
      const mate = nearestOf(this.squads[p.team].filter((m) => m !== p), ball.owner.x, ball.owner.y, true);
      if (mate) { mate.drivenFrame = this.frame; mate.state = 'press'; mate.moveToward(ball.owner.x, ball.owner.y, dt, 1.1); }
    }
    if (it.aimX !== undefined && it.aimX !== null) p.face = Math.atan2(it.aimY - p.y, it.aimX - p.x);
    if (!hasBall) return;
    if (it.pass) {
      // the best team-mate in the way he is facing
      let best = null, bestScore = -Infinity;
      for (const mate of this.squads[p.team]) {
        if (mate === p || mate.isKeeper) continue;
        const ang = Math.atan2(mate.y - p.y, mate.x - p.x);
        const align = Math.cos(ang - p.face);
        const s = align * 22 + (mate.x - p.x) * (p.team === 0 ? 1 : -1) * 0.4 - dist(p.x, p.y, mate.x, mate.y) * 0.2;
        if (s > bestScore) { bestScore = s; best = mate; }
      }
      if (best) strikePass(this, p, best, false);
    } else if (it.through) {
      const { mate } = choosePass(this, p);
      if (mate) strikePass(this, p, mate, true);
    } else if (it.lob) {
      strikeShot(this, p, 0.5, true);
    } else if (it.shootPower !== null && it.shootPower !== undefined) {
      strikeShot(this, p, it.shootPower, false);
      it.shootPower = null;
    }
  }

  switchActive() {
    const squad = this.squads[this.humanTeam].filter((p) => !p.isKeeper);
    const sorted = [...squad].sort((a, b) => dist(a.x, a.y, this.ball.x, this.ball.y) - dist(b.x, b.y, this.ball.x, this.ball.y));
    const i = sorted.indexOf(this.activePlayer);
    this.activePlayer = sorted[(i + 1) % sorted.length];
  }

  // ---- the world's tick (matchStep.js) ---------------------------------
  // one line each: the step functions take the match as their first
  // argument, so the class keeps its shape and the tick keeps its own file.
  update(dt) { updateMatch(this, dt); }
  idleWorld(dt) { idleWorld(this, dt); }
  afterBall(dt) { afterBall(this, dt); }
  tacklesAgainst(dt) { tacklesAgainst(this, dt); }
  checkLines() { checkLines(this); }
  onGoal(team) { onGoal(this, team); }
}
