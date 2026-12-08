// huntClimax.js — the second frame's quarry: the shot itself, frozen
// in flight inside the Dockside box in the dying light.

import { Match } from './match.js';
import { findGoldPhotoFinish } from './huntPhotoFinish.js';
import { huntEnv } from './huntEnv.js';

export function huntBuildup(minMinutes, minX, minNear) {
  for (let s = huntEnv.baseSeed; s < huntEnv.baseSeed + 14; s++) {
    const m = new Match({ seed: s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
    m.fxGoal = (end) => huntEnv.crowd.erupt(end ? 1150 : 130);
    const dt = 1 / 30;
    for (let t = 0; t < 140; t += dt) {
      m.update(dt);
      huntEnv.crowd.update(dt, t);
      const o = m.ball.owner;
      if (o && o.team === 0 && o.x > minX && m.stats[0].passDone >= 4 && m.phase === 'play'
        && m.elapsedMatchMinutes() >= minMinutes) {
        let near = 0;
        for (const sq of m.squads) for (const p of sq) {
          if (p !== o && Math.hypot(p.x - o.x, p.y - o.y) < 26) near++;
        }
        if (near >= minNear) return m;
      }
      if (m.phase === 'fulltime') break;
    }
  }
  return null;
}

// huntAttack — replay seeded demo matches until Gold are attacking the
// Dockside box in the dying light: the carrier deep in the last third, a
// marker closing on him, support beside him, and Voss on her line in the
// same frame — an attack frozen mid-move, not a possession at halfway
export function huntAttack(minMinutes, minX, seedCount) {
  for (let s = huntEnv.baseSeed; s < huntEnv.baseSeed + seedCount; s++) {
    const m = new Match({ seed: s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
    m.fxGoal = (end) => huntEnv.crowd.erupt(end ? 1150 : 130);
    const dt = 1 / 30;
    for (let t = 0; t < 140; t += dt) {
      m.update(dt);
      huntEnv.crowd.update(dt, t);
      const o = m.ball.owner;
      if (o && o.team === 0 && !o.isKeeper && o.x >= minX && m.phase === 'play'
        && m.elapsedMatchMinutes() >= minMinutes && m.stats[0].passDone >= 3) {
        let marker = false, support = false;
        for (const p of m.squads[1]) {
          if (!p.isKeeper && Math.hypot(p.x - o.x, p.y - o.y) < 12) marker = true;
        }
        for (const p of m.squads[0]) {
          if (p !== o && !p.isKeeper && Math.hypot(p.x - o.x, p.y - o.y) < 20) support = true;
        }
        const voss = m.squads[1].find((p) => p.voss);
        if (marker && support && voss && voss.x > 93) return m;
      }
      if (m.phase === 'fulltime') break;
    }
  }
  return null;
}

// huntClimax — the main frame's new quarry: not a man carrying the ball,
// but the shot itself, frozen in flight inside the Dockside box in the
// dying light — the ball travelling at Voss, Voss exploding off her line,
// the shooter a stride behind his own strike, the box full of men. Every
// seeded match is scanned and its best instant scored; the winning seed
// is then replayed step for step to that exact instant, so the staging
// stays deterministic. A struck ball only — nothing here touches the AI,
// the physics, or a single number of the game.
export function huntClimax(minMinutes, seedCount) {
  const dt = 1 / 30;
  let best = null;
  for (let s = huntEnv.baseSeed; s < huntEnv.baseSeed + seedCount && !(best && best.score >= 88); s++) {
    const m = new Match({ seed: s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
    m.fxGoal = (end) => huntEnv.crowd.erupt(end ? 1150 : 130);
    let step = 0;
    for (let t = 0; t < 140; t += dt) {
      m.update(dt);
      step++;
      const b = m.ball;
      if (m.phase === 'play' && !b.owner && b.lastTouch && b.lastTouch.team === 0
        && (b.strikeKind === 'shot' || b.strikeKind === 'lob')
        && b.vx > 15 && b.x >= 76 && b.x <= 103.5
        && Math.abs(b.y - 34) <= 17
        && b.flightStart && b.flightStart.x >= 68
        && m.elapsedMatchMinutes() >= minMinutes) {
        let near = 0;
        for (const sq of m.squads) for (const p of sq) {
          if (Math.hypot(p.x - b.x, p.y - b.y) < 17) near++;
        }
        const voss = m.squads[1][0];
        const shooterD = Math.hypot(b.lastTouch.x - b.x, b.lastTouch.y - b.y);
        if (near >= 3 && shooterD < 13 && voss.x > 93) {
          const score = near * 10 + (voss.state === 'dive' ? 26 : 0) + (b.z > 0.3 ? 8 : 0)
            + (b.x > 92 ? 7 : 0) + (b.strikeKind === 'lob' ? 4 : 0);
          if (!best || score > best.score) best = { s, step, score };
        }
      }
      if (m.phase === 'fulltime') break;
    }
  }
  if (!best) return null;
  const m = new Match({ seed: best.s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
  m.fxGoal = (end) => huntEnv.crowd.erupt(end ? 1150 : 130);
  for (let i = 0; i < best.step; i++) m.update(dt);
  return m;
}

// huntTriangleClimax — v1.16's first quarry, and the dossier's new
// first frame: inside the photo-finish match itself, the instant a
// harbour-bend strike is in flight with the golden triangle that
// bought it still drawn on the pitch in its afterglow — numbered
// nodes, dashed lines, the bend chip on the ball, Voss reading it
// late. The scan replays the one seed huntClimax-style and scores the
// bend's flight the same way; the winning instant is replayed step
// for step, so the triangle the frame shows is the triangle the match
// itself lit, at the points the passes were truly received (v1.18:
// the ball's own path, foot to foot — the nodes stand where each
// pass landed, and one more dashed leg runs from the last node to
// the boot the bend left, where the ball's trail takes over).
export function huntTriangleClimax() {
  const pf = findGoldPhotoFinish();
  if (!pf) return null;
  const dt = 1 / 30;
  const scan = new Match({ seed: pf.s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
  scan.fxGoal = (end) => huntEnv.crowd.erupt(end ? 1150 : 130);
  let best = null, step = 0, goalCount = 0;
  // v1.19: every bend flight keeps its own best step, and the goals
  // remember which flight scored them — the frame is the DECIDER's
  // flight when that flight clears the gate at all, not whichever
  // bend in the match happens to score highest. In seed 506 the two
  // are the same flight and the frame does not move; in the fresher
  // story the hunt now tells, an earlier bend at 58' outscores the
  // decider's, and without this the first frame would show the wrong
  // strike — a bright noon of a frame, LIGHT LEFT 31:50, telling a
  // goal the ledger's last line is not about.
  const flights = new Map(), goalFlights = [];
  for (let t = 0; t < 140; t += dt) {
    scan.update(dt);
    step++;
    const b = scan.ball;
    const tri = scan.tri[0];
    if (scan.phase === 'play' && !b.owner && b.strikeKind === 'bend'
      && b.lastTouch && b.lastTouch.team === 0
      && tri.afterglow > 0 && tri.verts
      && b.vx > 15 && b.x >= 70 && b.x <= 103.5
      && Math.abs(b.y - 34) <= 17
      && scan.elapsedMatchMinutes() >= 55) {
      let near = 0;
      for (const sq of scan.squads) for (const p of sq) {
        if (Math.hypot(p.x - b.x, p.y - b.y) < 17) near++;
      }
      const voss = scan.squads[1][0];
      const shooterD = Math.hypot(b.lastTouch.x - b.x, b.lastTouch.y - b.y);
      if (near >= 3 && shooterD < 14 && voss.x > 90) {
        const score = near * 10 + (voss.state === 'dive' ? 26 : 0) + (b.z > 0.3 ? 8 : 0)
          + (b.x > 92 ? 7 : 0) + 12;
        if (!best || score > best.score) best = { step, score };
        if (b.flightStart) {
          const fk = `${b.flightStart.x.toFixed(1)}|${b.flightStart.y.toFixed(1)}|bend`;
          const rec = flights.get(fk);
          if (!rec || score > rec.score) flights.set(fk, { step, score });
        }
      }
    }
    if (scan.phase === 'goal' && scan.goals.length > goalCount) {
      goalCount = scan.goals.length;
      const g = scan.goals[scan.goals.length - 1];
      goalFlights.push(g.team === 0 && scan.ball.strikeKind === 'bend' && scan.ball.flightStart
        ? `${scan.ball.flightStart.x.toFixed(1)}|${scan.ball.flightStart.y.toFixed(1)}|bend` : null);
    }
    if (scan.phase === 'fulltime') break;
  }
  const deciderFlight = flights.get(goalFlights[goalFlights.length - 1]);
  const chosen = deciderFlight ?? best;
  if (!chosen) return null;
  const m = new Match({ seed: pf.s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
  m.fxGoal = (end) => huntEnv.crowd.erupt(end ? 1150 : 130);
  for (let i = 0; i < chosen.step; i++) m.update(dt);
  return m;
}

// huntSameMatchClimax — the second frame's quarry in the tenth round:
// not any match's best strike, but the photo-finish match's own — the
// decider's flight itself, frozen over the box it won. The replay runs
// huntClimax's own scoring over the one seed, gated to the dying light
// (74' on, so the LIGHT LEFT bar is nearly gone in the frame), and the
// winning instant is replayed step for step, the way huntClimax does
// it. The gold hunt has already proven this match holds a lob over a
// diving Voss at 70 or more; if that proof ever fails to reproduce,
// null sends the frame back to the old chain untouched.
export function huntSameMatchClimax() {
  const pf = findGoldPhotoFinish();
  if (!pf) return null;
  const dt = 1 / 30;
  const scan = new Match({ seed: pf.s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
  scan.fxGoal = (end) => huntEnv.crowd.erupt(end ? 1150 : 130);
  let best = null, step = 0;
  for (let t = 0; t < 140; t += dt) {
    scan.update(dt);
    step++;
    const b = scan.ball;
    if (scan.phase === 'play' && !b.owner && b.lastTouch && b.lastTouch.team === 0
      && (b.strikeKind === 'shot' || b.strikeKind === 'lob' || b.strikeKind === 'bend')
      && b.vx > 15 && b.x >= 76 && b.x <= 103.5
      && Math.abs(b.y - 34) <= 17
      && b.flightStart && b.flightStart.x >= 68
      && scan.elapsedMatchMinutes() >= 74) {
      let near = 0;
      for (const sq of scan.squads) for (const p of sq) {
        if (Math.hypot(p.x - b.x, p.y - b.y) < 17) near++;
      }
      const voss = scan.squads[1][0];
      const shooterD = Math.hypot(b.lastTouch.x - b.x, b.lastTouch.y - b.y);
      if (near >= 3 && shooterD < 13 && voss.x > 93) {
        const score = near * 10 + (voss.state === 'dive' ? 26 : 0) + (b.z > 0.3 ? 8 : 0)
          + (b.x > 92 ? 7 : 0) + (b.strikeKind === 'lob' ? 4 : 0) + (b.strikeKind === 'bend' ? 6 : 0);
        // v1.11: within the SAME flight, the frozen instant rides to
        // the ball's peak — v1.10's catch froze the decider's lob at
        // z 2.58 of a flight that peaks at 3.21 a few steps later,
        // nearer the goal, the ball higher over the diving keeper.
        // A step of the same flight (same strike point, same kind)
        // whose score is within 7 of the flight's best — one x-bonus,
        // never the dive's 26 — may take the frame on height alone.
        // Another flight still has to win on score, exactly as before.
        const flightKey = `${b.flightStart.x.toFixed(1)}|${b.flightStart.y.toFixed(1)}|${b.strikeKind}`;
        if (!best || score > best.score) best = { step, score, flightKey, z: b.z };
        else if (flightKey === best.flightKey && score >= best.score - 7 && b.z > best.z) {
          best = { step, score: best.score, flightKey, z: b.z };
        }
      }
    }
    if (scan.phase === 'fulltime') break;
  }
  if (!best) return null;
  const m = new Match({ seed: pf.s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
  m.fxGoal = (end) => huntEnv.crowd.erupt(end ? 1150 : 130);
  for (let i = 0; i < best.step; i++) m.update(dt);
  return m;
}

// measureDecider — one tracked replay of a seeded match, gathering the
// two things the gold hunt below judges it by: the pack around the LAST
// goal's scorer at the celebration's captured step (the densest-step
// rule the goal frame itself uses — most mates inside fifteen, the
// card window preferred on a tie), and the match's best struck-ball
// climax under huntClimax's own scoring, gated to the dying light
// (74' on). The match never reads the crowd, so the replay needs none.
