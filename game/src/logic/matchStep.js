// matchStep.js — the world's tick, split from the Match it steps:
// the clock, the goal window, catches, tackles, lines and goals.
// Each step takes the match as its first argument; the class in
// match.js keeps one-line methods that call them.

import { runAI, nearestOf } from './ai.js';
import {
  HALF_SECONDS, GOAL_Y, GOAL_HALF, CROSSBAR_Z, PITCH_W, PITCH_H, TACKLE_RANGE,
  TACKLE_CHANCE, TACKLE_TICK, TACKLE_COOLDOWN, KEEPER_REACH_Z,
  clamp, dist,
} from '../engine/config.js';

  // ---- the world's tick ---------------------------------------------------
  export function updateMatch(m, dt) {
    m.frame++;
    m.time += dt;
    if (m.callout) { m.callout.t += dt; if (m.callout.t > m.callout.ttl) m.callout = null; }
    if (m.calloutCooldown > 0) m.calloutCooldown -= dt;

    if (m.phase === 'goal') {
      m.phaseT -= dt;
      idleWorld(m, dt);
      if (m.phaseT <= 0) m.kickoff(m.lastScorerTeam === 0 ? 1 : 0);
      return;
    }
    if (m.phase === 'halftime' || m.phase === 'decision' || m.phase === 'fulltime') {
      idleWorld(m, dt);
      return;
    }

    // play
    m.clockSec += dt;
    m.wind.update(dt);
    if (m.wind.justGusted) m.raiseCallout('WIND GUST', `PASSES ${m.wind.driftWord()} — AIM OFF FOR IT`);
    const totalMin = m.elapsedMatchMinutes();
    if (totalMin > 80 && !m.lastMinuteCalled) {
      m.lastMinuteCalled = true;
      m.raiseCallout('LAST MINUTE', 'LEAVE EVERYTHING FORWARD — THE FERRY IS CASTING OFF');
    }

    m.driveHuman(dt);
    runAI(m, dt);
    m.ball.update(dt, m.wind);
    if (m.ball.owner) tacklesAgainst(m, dt);
    else afterBall(m, dt);
    if (!m.ball.owner && m.ball.z > 0 && (m.ball.strikeKind === 'shot' || m.ball.strikeKind === 'lob' || m.ball.strikeKind === 'bend')) {
      const pk = m.ball.strikeKind === 'lob' ? 'lob' : 'shot';
      m.peakByKind[pk] = Math.max(m.peakByKind[pk], m.ball.flightPeakZ);
    }

    for (let t = 0; t < 2; t++) {
      for (const p of m.squads[t]) {
        p.drainStamina(dt, m.tactic[t] ? m.tactic[t].drainMult : 1);
        if (p.tackleCool > 0) p.tackleCool -= dt;
        if (p.stumbleT > 0) p.stumbleT -= dt;
      }
      if (m.ball.owner && m.ball.owner.team === t) m.stats[t].possT += dt;
      // the golden triangle burns down, and its afterglow with it
      const tri = m.tri[t];
      if (tri.lit > 0) tri.lit -= dt;
      if (tri.afterglow > 0) {
        tri.afterglow -= dt;
        if (tri.afterglow <= 0 && tri.lit <= 0) tri.verts = null;
      }
    }

    // the running-on-empty card: once a half, when the played side is spent
    if (m.humanTeam >= 0 && !m.decisionUsed[m.half - 1]) {
      const mine = m.squads[m.humanTeam];
      const avg = mine.reduce((s, p) => s + p.stamina, 0) / mine.length;
      if (avg < 40) {
        m.decisionUsed[m.half - 1] = true;
        m.phase = 'decision';
        m.pendingDecision = { team: m.humanTeam, reason: 'RUNNING ON EMPTY' };
        const spent = mine.reduce((a, b) => (a.stamina < b.stamina ? a : b));
        m.raiseCallout('RUNNING ON EMPTY', `No.${spent.no} ${spent.name} HAS NOTHING LEFT — PICK A CARD`);
      }
    }

    if (m.clockSec >= HALF_SECONDS) {
      if (m.half === 1) {
        m.phase = 'halftime';
        m.audio?.whistle(2);
        m.pendingDecision = m.humanTeam >= 0 ? { team: m.humanTeam, reason: 'HALF TIME' } : null;
        const aiTeam = m.humanTeam === 0 ? 1 : 0;
        m.applyTactic(aiTeam, m.aiPickTactic(aiTeam));
        if (m.humanTeam < 0) {
          m.applyTactic(0, m.aiPickTactic(0));
          m.applyTactic(1, m.aiPickTactic(1));
          m.half = 2; m.clockSec = 0; m.decisionUsed = [false, false];
          m.kickoff(1);
        }
      } else {
        m.phase = 'fulltime';
        m.audio?.whistle(3);
        m.raiseCallout('FULL TIME', 'THE FERRY SAILS — THE LIGHTS GO OUT');
      }
    }
  }

  // idleWorld — during pauses the men keep their feet moving and the ball
  // rests. In the goal window the scorer's called-in mates run to their
  // spots beside him and join the celebration when they arrive; every
  // other pause, and every other man, is exactly as it always was.
  export function idleWorld(m, dt) {
    const gather = m.phase === 'goal' && m.celebrants && m.lastScorer;
    for (const squad of m.squads) for (const p of squad) {
      if (p.state === 'celebrate') { p.runPhase += dt * 9; continue; }
      const spot = gather ? m.celebrants.get(p) : null;
      if (spot) {
        p.state = 'run';
        const left = p.moveToward(spot.x, spot.y, dt, 1);
        if (left <= 1.4) {
          p.state = 'celebrate';
          p.face = Math.atan2(m.lastScorer.y - p.y, m.lastScorer.x - p.x);
        }
        continue;
      }
      p.state = 'idle';
    }
    if (m.ball.owner) m.ball.update(dt, null);
  }

  // afterBall — catches, control, tackles, posts, goals and throw-ins
  export function afterBall(m, dt) {
    const ball = m.ball;
    if (ball.owner) return;

    // a keeper's catch: close, low, and hers — a lob above her reach is none of those
    for (let t = 0; t < 2; t++) {
      const keeper = m.squads[t][0];
      const dKeep = dist(ball.x, ball.y, keeper.x, keeper.y);
      // but never her own throw come straight back: a punt tops out
      // below her reach and is still beside her for its first steps,
      // so gathering it again in the same breath froze whole matches
      // — she threw, she caught, she threw, she caught, to the whistle
      // (the freeze Cio found in her hands, 8 Dec). Until another man
      // has struck it, a ball she has just thrown is not hers to catch
      const herOwnThrow = ball.lastTouch === keeper && ball.strikeKind === 'punt';
      if (!herOwnThrow && dKeep < 3.1 && ball.z < KEEPER_REACH_Z && (ball.speed() > 2 || dKeep < 1.6)) {
        const wasShot = (ball.strikeKind === 'shot' || ball.strikeKind === 'lob' || ball.strikeKind === 'bend') && ball.lastTouch && ball.lastTouch.team !== t;
        ball.owner = keeper;
        ball.intended = null;
        keeper.holdBallT = 0.9;
        keeper.state = 'hold';
        m.resetTriangles();   // a gather restarts everything: no chain survives her hands
        if (wasShot) {
          m.stats[t].saves++;
          if (keeper.voss) {
            m.vossSaves++;
            m.raiseCallout('DENIED BY VOSS', 'SHE WAITED, SHE READ IT, SHE TOOK IT');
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
        for (const foe of m.squads[1 - ball.lastTouch.team]) {
          if (foe.isKeeper || foe.stumbleT > 0) continue;
          if (dist(ball.x, ball.y, foe.x, foe.y) < 1.9) { taker = foe; break; }
        }
      }
      for (let t = 0; t < 2 && !taker; t++) {
        for (const p of m.squads[t]) {
          if (p.isKeeper || p.stumbleT > 0) continue;
          const reach = ball.intended === p ? 2.6 : 1.7;
          if (dist(ball.x, ball.y, p.x, p.y) < reach && ball.speed() < (ball.intended === p ? 46 : 26)) { taker = p; break; }
        }
      }
      if (taker) {
        // the golden triangle's bookkeeping, read off the touch itself:
        // a pass that lands with the man it was aimed at extends his
        // side's chain (a keeper's punt starts a new count, it does not
        // extend one); a pass cut out, or a loose ball gathered by
        // either side, ends the chain it belonged to
        const passer = ball.lastTouch, kind = ball.strikeKind;
        const completed = ball.intended === taker && passer && passer.team === taker.team;
        if (completed) {
          m.stats[taker.team].passDone++;
          if ((kind === 'pass' || kind === 'through') && !passer.isKeeper) {
            m.notePassCompleted(taker.team, ball.flightStart ?? { x: passer.x, y: passer.y }, passer);
          } else {
            m.resetTriangle(taker.team);
          }
        } else if (passer) {
          m.resetTriangle(passer.team);
        }
        ball.owner = taker;
        ball.intended = null;
        if (m.humanTeam === taker.team) m.activePlayer = taker;
        return;
      }
    }

    checkLines(m);
  }

  // tacklesAgainst — the carrier's shadow: front-on lunges, a coin-flip each
  export function tacklesAgainst(m, dt) {
    const carrier = m.ball.owner;
    if (!carrier || carrier.isKeeper) return;
    for (const foe of m.squads[1 - carrier.team]) {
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
      if (m.rng() < TACKLE_CHANCE) {
        m.ball.owner = foe;
        m.ball.intended = null;
        m.resetTriangle(carrier.team);   // a tackle lands: the carrier's chain dies with the ball
        if (m.humanTeam === foe.team) m.activePlayer = foe;
        carrier.stumbleT = 0.5;
      } else {
        foe.stumbleT = 0.7;   // beaten: the lunge bought the carrier his room
      }
    }
  }

  export function checkLines(m) {
    const ball = m.ball;
    // goals and goal kicks on the two goal lines
    for (const side of [0, 1]) {
      const lineX = side === 0 ? 0 : PITCH_W;
      const crossed = side === 0 ? ball.x <= 0.4 : ball.x >= PITCH_W - 0.4;
      if (!crossed || ball.owner) continue;
      const inMouth = Math.abs(ball.y - GOAL_Y) <= GOAL_HALF;
      if (inMouth && ball.z < CROSSBAR_Z) { onGoal(m, side === 0 ? 1 : 0); return; }
      // the woodwork: a ball clipping the post mouth bounces back in play
      const nearPost = Math.abs(Math.abs(ball.y - GOAL_Y) - GOAL_HALF) < 0.9;
      if (nearPost && ball.z < CROSSBAR_Z && Math.abs(ball.x - lineX) < 1.6) {
        ball.vx = -ball.vx * 0.55;
        ball.x = lineX + (side === 0 ? 1.7 : -1.7);
        if (ball.strikeKind === 'shot' || ball.strikeKind === 'lob') m.raiseCallout('OFF THE POST', 'GOLDEN CHANCE — INCHES FROM GLORY');
        return;
      }
      if (Math.abs(ball.x - lineX) > 3.4) {
        // a goal kick: the defending keeper gathers and restarts
        const keeper = m.squads[side][0];
        ball.x = keeper.x; ball.y = keeper.y;
        ball.vx = 0; ball.vy = 0; ball.z = 0;
        ball.owner = keeper; keeper.holdBallT = 0.7; keeper.state = 'hold';
        m.resetTriangles();
        return;
      }
    }
    // throw-ins on the long sides: nearest man of the side that did not touch it
    if ((ball.y <= 0.3 || ball.y >= PITCH_H - 0.3) && ball.z === 0 && !ball.owner) {
      const other = ball.lastTouch ? 1 - ball.lastTouch.team : 0;
      const taker = nearestOf(m.squads[other], ball.x, clamp(ball.y, 1, PITCH_H - 1), true);
      if (taker) {
        ball.y = clamp(ball.y, 1.2, PITCH_H - 1.2);
        ball.vx = 0; ball.vy = 0;
        taker.x = ball.x; taker.y = ball.y;
        ball.owner = taker;
        m.resetTriangles();   // a throw-in is a restart: both chains start over
        if (m.humanTeam === other) m.activePlayer = taker;
      }
    }
  }

  export function onGoal(m, scoringTeam) {
    const ball = m.ball;
    const scorer = ball.lastTouch && ball.lastTouch.team === scoringTeam ? ball.lastTouch : nearestOf(m.squads[scoringTeam], ball.x, ball.y, true);
    const minute = Math.floor(m.elapsedMatchMinutes()) + 1;
    m.goals.push({ minute, no: scorer.no, name: scorer.name, team: scoringTeam });
    scorer.goals++;
    scorer.state = 'celebrate';
    m.lastScorer = scorer;
    // the celebration gathers (the one behaviour Cio's v1.8 mandate
    // opened): the scorer's three nearest team-mates are called in to a
    // loose arc of spots around him, on the side each man runs in from,
    // and idleWorld runs them in while the window lasts. Opponents, the
    // keepers and the far men hold their places, exactly as before, and
    // the kickoff that ends the window resets every man home as always
    // — nothing here can touch the match that follows.
    m.celebrants = new Map();
    const mates = m.squads[scoringTeam]
      .filter((p) => p !== scorer && !p.isKeeper)
      .sort((a, b) => dist(a.x, a.y, scorer.x, scorer.y) - dist(b.x, b.y, scorer.x, scorer.y))
      .slice(0, 3);
    for (const p of mates) {
      const ang = Math.atan2(p.y - scorer.y, p.x - scorer.x);
      m.celebrants.set(p, { x: scorer.x + Math.cos(ang) * 4.6, y: scorer.y + Math.sin(ang) * 4.6 });
    }
    m.lastScorerTeam = scoringTeam;
    m.phase = 'goal';
    m.phaseT = 2.6;
    ball.vx *= 0.1; ball.vy *= 0.1;
    m.resetTriangles();
    m.raiseCallout('GOAL!', `No.${scorer.no} ${scorer.name} — ${m.clubName(scoringTeam)}`, 2.5, true);
    m.audio?.whistle(1);
    m.audio?.swell();
    if (m.fxGoal) m.fxGoal(scoringTeam === 0 ? 1 : 0);
  }
