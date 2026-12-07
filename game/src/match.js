// match.js — the match itself: the clock that is also the light, two halves,
// kick-offs, goals, tackles, the stats ledger, and the tactic cards that stop
// play twice a game and change real numbers when they are played.

import { Ball } from './ball.js';
import { HarbourWind } from './wind.js';
import { makeSquads } from './players.js';
import { runAI, strikePass, strikeShot, choosePass, nearestOf } from './ai.js';
import {
  HALF_SECONDS, GOAL_Y, GOAL_HALF, CROSSBAR_Z, PITCH_W, PITCH_H, TACKLE_RANGE,
  TACKLE_CHANCE, TACKLE_TICK, TACKLE_COOLDOWN, KEEPER_REACH_Z, TACTICS,
  createRng, clamp, dist,
} from './config.js';

function emptyStats() {
  return { passTry: 0, passDone: 0, passDist: 0, shots: 0, saves: 0, possT: 0 };
}

export class Match {
  // humanTeam: 0 for a played match, -1 for a demo (both sides AI)
  constructor({ seed = 1, windBand = 'breezy', humanTeam = 0, audio = null } = {}) {
    this.seed = seed;
    this.rng = createRng(seed * 104729 + 5);
    this.wind = new HarbourWind(windBand, seed);
    this.humanTeam = humanTeam;
    this.audio = audio;
    this.fxGoal = null;             // main wires the crowd eruption in here
    this.ball = new Ball();
    this.squads = makeSquads();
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
  }

  // kickoff — everyone home, the ball given to the kicking side's midfielder
  kickoff(team) {
    for (const squad of this.squads) for (const p of squad) { p.resetToHome(); p.diveT = 0; p.sense = []; }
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
  // through the first half, then a long smooth fall to a quarter as the
  // ferry's light runs out, so the last minutes are played in dying light
  lightLevel() {
    const frac = this.lightLeft().frac;
    if (frac >= 0.5) return 1;
    const t = (0.5 - frac) / 0.5;   // 0 at half time, 1 at the last whistle
    return 0.25 + 0.75 * Math.pow(1 - t, 1.6);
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
      if (hasBall) p.face = Math.atan2((this.squads[1][0].y) - p.y, (p.team === 0 ? PITCH_W : 0) - p.x);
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

  // ---- the world's tick ---------------------------------------------------
  update(dt) {
    this.frame++;
    this.time += dt;
    if (this.callout) { this.callout.t += dt; if (this.callout.t > this.callout.ttl) this.callout = null; }
    if (this.calloutCooldown > 0) this.calloutCooldown -= dt;

    if (this.phase === 'goal') {
      this.phaseT -= dt;
      this.idleWorld(dt);
      if (this.phaseT <= 0) this.kickoff(this.lastScorerTeam === 0 ? 1 : 0);
      return;
    }
    if (this.phase === 'halftime' || this.phase === 'decision' || this.phase === 'fulltime') {
      this.idleWorld(dt);
      return;
    }

    // play
    this.clockSec += dt;
    this.wind.update(dt);
    if (this.wind.justGusted) this.raiseCallout('WIND GUST', `PASSES ${this.wind.driftWord()} — AIM OFF FOR IT`);
    const totalMin = this.elapsedMatchMinutes();
    if (totalMin > 80 && !this.lastMinuteCalled) {
      this.lastMinuteCalled = true;
      this.raiseCallout('LAST MINUTE', 'LEAVE EVERYTHING FORWARD — THE FERRY IS CASTING OFF');
    }

    this.driveHuman(dt);
    runAI(this, dt);
    this.ball.update(dt, this.wind);
    if (this.ball.owner) this.tacklesAgainst(dt);
    else this.afterBall(dt);
    if (!this.ball.owner && this.ball.z > 0 && (this.ball.strikeKind === 'shot' || this.ball.strikeKind === 'lob')) {
      this.peakByKind[this.ball.strikeKind] = Math.max(this.peakByKind[this.ball.strikeKind], this.ball.flightPeakZ);
    }

    for (let t = 0; t < 2; t++) {
      for (const p of this.squads[t]) {
        p.drainStamina(dt, this.tactic[t] ? this.tactic[t].drainMult : 1);
        if (p.tackleCool > 0) p.tackleCool -= dt;
        if (p.stumbleT > 0) p.stumbleT -= dt;
      }
      if (this.ball.owner && this.ball.owner.team === t) this.stats[t].possT += dt;
    }

    // the running-on-empty card: once a half, when the played side is spent
    if (this.humanTeam >= 0 && !this.decisionUsed[this.half - 1]) {
      const mine = this.squads[this.humanTeam];
      const avg = mine.reduce((s, p) => s + p.stamina, 0) / mine.length;
      if (avg < 40) {
        this.decisionUsed[this.half - 1] = true;
        this.phase = 'decision';
        this.pendingDecision = { team: this.humanTeam, reason: 'RUNNING ON EMPTY' };
        const spent = mine.reduce((a, b) => (a.stamina < b.stamina ? a : b));
        this.raiseCallout('RUNNING ON EMPTY', `No.${spent.no} ${spent.name} HAS NOTHING LEFT — PICK A CARD`);
      }
    }

    if (this.clockSec >= HALF_SECONDS) {
      if (this.half === 1) {
        this.phase = 'halftime';
        this.audio?.whistle(2);
        this.pendingDecision = this.humanTeam >= 0 ? { team: this.humanTeam, reason: 'HALF TIME' } : null;
        const aiTeam = this.humanTeam === 0 ? 1 : 0;
        this.applyTactic(aiTeam, this.aiPickTactic(aiTeam));
        if (this.humanTeam < 0) {
          this.applyTactic(0, this.aiPickTactic(0));
          this.applyTactic(1, this.aiPickTactic(1));
          this.half = 2; this.clockSec = 0; this.decisionUsed = [false, false];
          this.kickoff(1);
        }
      } else {
        this.phase = 'fulltime';
        this.audio?.whistle(3);
        this.raiseCallout('FULL TIME', 'THE FERRY SAILS — THE LIGHTS GO OUT');
      }
    }
  }

  // idleWorld — during pauses the men keep their feet moving and the ball
  // rests. In the goal window the scorer's called-in mates run to their
  // spots beside him and join the celebration when they arrive; every
  // other pause, and every other man, is exactly as it always was.
  idleWorld(dt) {
    const gather = this.phase === 'goal' && this.celebrants && this.lastScorer;
    for (const squad of this.squads) for (const p of squad) {
      if (p.state === 'celebrate') { p.runPhase += dt * 9; continue; }
      const spot = gather ? this.celebrants.get(p) : null;
      if (spot) {
        p.state = 'run';
        const left = p.moveToward(spot.x, spot.y, dt, 1);
        if (left <= 1.4) {
          p.state = 'celebrate';
          p.face = Math.atan2(this.lastScorer.y - p.y, this.lastScorer.x - p.x);
        }
        continue;
      }
      p.state = 'idle';
    }
    if (this.ball.owner) this.ball.update(dt, null);
  }

  // afterBall — catches, control, tackles, posts, goals and throw-ins
  afterBall(dt) {
    const ball = this.ball;
    if (ball.owner) return;

    // a keeper's catch: close, low, and hers — a lob above her reach is none of those
    for (let t = 0; t < 2; t++) {
      const keeper = this.squads[t][0];
      const dKeep = dist(ball.x, ball.y, keeper.x, keeper.y);
      // but never her own throw come straight back: a punt tops out
      // below her reach and is still beside her for its first steps,
      // so gathering it again in the same breath froze whole matches
      // — she threw, she caught, she threw, she caught, to the whistle
      // (the freeze Cio found in her hands, 8 Dec). Until another man
      // has struck it, a ball she has just thrown is not hers to catch
      const herOwnThrow = ball.lastTouch === keeper && ball.strikeKind === 'punt';
      if (!herOwnThrow && dKeep < 3.1 && ball.z < KEEPER_REACH_Z && (ball.speed() > 2 || dKeep < 1.6)) {
        const wasShot = (ball.strikeKind === 'shot' || ball.strikeKind === 'lob') && ball.lastTouch && ball.lastTouch.team !== t;
        ball.owner = keeper;
        ball.intended = null;
        keeper.holdBallT = 0.9;
        keeper.state = 'hold';
        if (wasShot) {
          this.stats[t].saves++;
          if (keeper.voss) {
            this.vossSaves++;
            this.raiseCallout('DENIED BY VOSS', 'SHE WAITED, SHE READ IT, SHE TOOK IT');
          }
        }
        return;
      }
    }

    // first touch: the intended receiver, or whoever it runs to — and a pass
    // that has travelled can be cut out by a man standing in its lane
    if (ball.z < 1.3) {
      let taker = null;
      if (ball.intended && ball.lastTouch && (ball.strikeKind === 'pass' || ball.strikeKind === 'through')
        && dist(ball.x, ball.y, ball.flightStart.x, ball.flightStart.y) > 8 && ball.speed() < 40) {
        for (const foe of this.squads[1 - ball.lastTouch.team]) {
          if (foe.isKeeper || foe.stumbleT > 0) continue;
          if (dist(ball.x, ball.y, foe.x, foe.y) < 1.9) { taker = foe; break; }
        }
      }
      for (let t = 0; t < 2 && !taker; t++) {
        for (const p of this.squads[t]) {
          if (p.isKeeper || p.stumbleT > 0) continue;
          const reach = ball.intended === p ? 2.6 : 1.7;
          if (dist(ball.x, ball.y, p.x, p.y) < reach && ball.speed() < (ball.intended === p ? 46 : 26)) { taker = p; break; }
        }
      }
      if (taker) {
        if (ball.intended === taker && ball.lastTouch && ball.lastTouch.team === taker.team) {
          this.stats[taker.team].passDone++;
        }
        ball.owner = taker;
        ball.intended = null;
        if (this.humanTeam === taker.team) this.activePlayer = taker;
        return;
      }
    }

    this.checkLines();
  }

  // tacklesAgainst — the carrier's shadow: front-on lunges, a coin-flip each
  tacklesAgainst(dt) {
    const carrier = this.ball.owner;
    if (!carrier || carrier.isKeeper) return;
    for (const foe of this.squads[1 - carrier.team]) {
      if (foe.isKeeper || foe.tackleCool > 0 || foe.stumbleT > 0) continue;
      const d = dist(foe.x, foe.y, carrier.x, carrier.y);
      if (d > TACKLE_RANGE) continue;
      // from the front: the lunge only comes when he can see the carrier's chest
      const toFoe = Math.atan2(foe.y - carrier.y, foe.x - carrier.x);
      let facing = Math.cos(toFoe - carrier.face);
      if (facing < 0.05) continue;
      foe.tackleT = (foe.tackleT ?? 0) + dt;
      if (foe.tackleT < TACKLE_TICK) continue;
      foe.tackleT = 0;
      foe.tackleCool = TACKLE_COOLDOWN;
      if (this.rng() < TACKLE_CHANCE) {
        this.ball.owner = foe;
        this.ball.intended = null;
        if (this.humanTeam === foe.team) this.activePlayer = foe;
        carrier.stumbleT = 0.5;
      } else {
        foe.stumbleT = 0.7;   // beaten: the lunge bought the carrier his room
      }
    }
  }

  checkLines() {
    const ball = this.ball;
    // goals and goal kicks on the two goal lines
    for (const side of [0, 1]) {
      const lineX = side === 0 ? 0 : PITCH_W;
      const crossed = side === 0 ? ball.x <= 0.4 : ball.x >= PITCH_W - 0.4;
      if (!crossed || ball.owner) continue;
      const inMouth = Math.abs(ball.y - GOAL_Y) <= GOAL_HALF;
      if (inMouth && ball.z < CROSSBAR_Z) { this.onGoal(side === 0 ? 1 : 0); return; }
      // the woodwork: a ball clipping the post mouth bounces back in play
      const nearPost = Math.abs(Math.abs(ball.y - GOAL_Y) - GOAL_HALF) < 0.9;
      if (nearPost && ball.z < CROSSBAR_Z && Math.abs(ball.x - lineX) < 1.6) {
        ball.vx = -ball.vx * 0.55;
        ball.x = lineX + (side === 0 ? 1.7 : -1.7);
        if (ball.strikeKind === 'shot' || ball.strikeKind === 'lob') this.raiseCallout('OFF THE POST', 'GOLDEN CHANCE — INCHES FROM GLORY');
        return;
      }
      if (Math.abs(ball.x - lineX) > 3.4) {
        // a goal kick: the defending keeper gathers and restarts
        const keeper = this.squads[side][0];
        ball.x = keeper.x; ball.y = keeper.y;
        ball.vx = 0; ball.vy = 0; ball.z = 0;
        ball.owner = keeper; keeper.holdBallT = 0.7; keeper.state = 'hold';
        return;
      }
    }
    // throw-ins on the long sides: nearest man of the side that did not touch it
    if ((ball.y <= 0.3 || ball.y >= PITCH_H - 0.3) && ball.z === 0 && !ball.owner) {
      const other = ball.lastTouch ? 1 - ball.lastTouch.team : 0;
      const taker = nearestOf(this.squads[other], ball.x, clamp(ball.y, 1, PITCH_H - 1), true);
      if (taker) {
        ball.y = clamp(ball.y, 1.2, PITCH_H - 1.2);
        ball.vx = 0; ball.vy = 0;
        taker.x = ball.x; taker.y = ball.y;
        ball.owner = taker;
        if (this.humanTeam === other) this.activePlayer = taker;
      }
    }
  }

  onGoal(scoringTeam) {
    const ball = this.ball;
    const scorer = ball.lastTouch && ball.lastTouch.team === scoringTeam ? ball.lastTouch : nearestOf(this.squads[scoringTeam], ball.x, ball.y, true);
    const minute = Math.floor(this.elapsedMatchMinutes()) + 1;
    this.goals.push({ minute, no: scorer.no, name: scorer.name, team: scoringTeam });
    scorer.goals++;
    scorer.state = 'celebrate';
    this.lastScorer = scorer;
    // the celebration gathers (the one behaviour Cio's v1.8 mandate
    // opened): the scorer's three nearest team-mates are called in to a
    // loose arc of spots around him, on the side each man runs in from,
    // and idleWorld runs them in while the window lasts. Opponents, the
    // keepers and the far men hold their places, exactly as before, and
    // the kickoff that ends the window resets every man home as always
    // — nothing here can touch the match that follows.
    this.celebrants = new Map();
    const mates = this.squads[scoringTeam]
      .filter((p) => p !== scorer && !p.isKeeper)
      .sort((a, b) => dist(a.x, a.y, scorer.x, scorer.y) - dist(b.x, b.y, scorer.x, scorer.y))
      .slice(0, 3);
    for (const p of mates) {
      const ang = Math.atan2(p.y - scorer.y, p.x - scorer.x);
      this.celebrants.set(p, { x: scorer.x + Math.cos(ang) * 4.6, y: scorer.y + Math.sin(ang) * 4.6 });
    }
    this.lastScorerTeam = scoringTeam;
    this.phase = 'goal';
    this.phaseT = 2.6;
    ball.vx *= 0.1; ball.vy *= 0.1;
    this.raiseCallout('GOAL!', `No.${scorer.no} ${scorer.name} — ${scoringTeam === 0 ? 'KESTREL GOLD' : 'DOCKSIDE TEAL'}`, 2.5, true);
    this.audio?.whistle(1);
    this.audio?.swell();
    if (this.fxGoal) this.fxGoal(scoringTeam === 0 ? 1 : 0);
  }
}
