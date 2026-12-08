// selftest.js — the in-page selftest the whole build is verified by:
// nineteen checks, from the keeper's hands to the dying light.

import { Match } from './match.js';
import { Crowd } from './crowd.js';
import { Ball } from './ball.js';
import { Player } from './players.js';
import { HarbourWind } from '../engine/wind.js';
import { TACTICS } from '../engine/config.js';
import { drawScene } from '../art/scene.js';
import { project } from '../art/project.js';
import { simulate } from './simulate.js';

export function runSelftest() {
  const checks = [];
  const add = (name, pass, detail) => checks.push({ name, pass: !!pass, detail: String(detail) });

  // a whole demo match, start to whistle
  const crowd2 = new Crowd(9);
  let eruptions = 0;
  const m = new Match({ seed: 7, windBand: 'breezy', humanTeam: -1, audio: null });
  m.fxGoal = () => { eruptions++; crowd2.erupt(640); };
  simulate(m, 220);
  add('full match reaches full time', m.phase === 'fulltime', `phase=${m.phase} goals=${m.goals.length}`);
  const passDone = m.stats[0].passDone + m.stats[1].passDone;
  const passDist = m.stats[0].passDist + m.stats[1].passDist;
  add('average pass travels over 15 units', passDone > 0 && passDist / passDone > 15, `avg=${passDone ? (passDist / passDone).toFixed(1) : 'n/a'} over ${passDone} passes`);
  add('a shot rises past z 1.0', m.peakByKind.shot > 1.0, `peak shot z=${m.peakByKind.shot.toFixed(2)}`);
  add('a lob climbs past z 3.0', m.peakByKind.lob > 3.0, `peak lob z=${m.peakByKind.lob.toFixed(2)}`);
  add('a goal sets the crowd wave off', m.goals.length > 0 && eruptions === m.goals.length, `goals=${m.goals.length} eruptions=${eruptions}`);
  add('keepers make saves', m.stats[0].saves + m.stats[1].saves > 0, `saves=${m.stats[0].saves}+${m.stats[1].saves} voss=${m.vossSaves}`);

  // the celebration gathers (the behaviour Cio's v1.8 mandate opened):
  // when a goal goes in, the scorer's nearest mates run in and join him
  // — by the peak of the window at least two of them stand within
  // twelve units of the man who scored
  const gm = new Match({ seed: 7, windBand: 'breezy', humanTeam: -1, audio: null });
  let peakMates = 0, peakScorer = 'none';
  {
    const dt = 1 / 30;
    for (let t = 0; t < 200; t += dt) {
      gm.update(dt);
      if (gm.phase === 'goal' && gm.goals.length) {
        const g = gm.goals[gm.goals.length - 1];
        const scorer = gm.squads[g.team].find((p) => p.no === g.no);
        if (scorer) {
          let n = 0;
          for (const p of gm.squads[g.team]) {
            if (p !== scorer && Math.hypot(p.x - scorer.x, p.y - scorer.y) <= 12) n++;
          }
          if (n > peakMates) { peakMates = n; peakScorer = `No.${g.no} ${g.name}`; }
        }
      }
      if (gm.phase === 'fulltime') break;
    }
  }
  add('the celebration gathers around the scorer', peakMates >= 2, `peak ${peakMates} mates within 12 of ${peakScorer}`);

  // the keeper's hands (the freeze Cio found on his iPad, 8 Dec): a
  // throw she has just made is not hers to catch again in the same
  // breath, and while she holds the ball nobody hunts it. Seed 81 is
  // the match that used to lock — Hale gathered his own punt again
  // and again from 75s to the whistle (17.4s held, hunters at 0.00)
  const km = new Match({ seed: 81, windBand: 'breezy', humanTeam: -1, audio: null });
  let longestHold = 0, holdRun = 0, closestHunter = Infinity;
  {
    const dt = 1 / 30;
    for (let t = 0; t < 200; t += dt) {
      km.update(dt);
      const o = km.ball.owner;
      if (o && o.isKeeper && km.phase === 'play') {
        holdRun += dt;
        if (holdRun > longestHold) longestHold = holdRun;
        for (const foe of km.squads[1 - o.team]) {
          const d = Math.hypot(foe.x - o.x, foe.y - o.y);
          if (d < closestHunter) closestHunter = d;
        }
      } else holdRun = 0;
      if (km.phase === 'fulltime') break;
    }
  }
  add('a keeper always gets her throw away', longestHold < 1.6, `longest held ${longestHold.toFixed(2)}s in the match that used to lock`);
  add('nobody hunts a ball already in the keeper\u2019s hands', closestHunter > 3, `closest hunter ${closestHunter === Infinity ? 'n/a' : closestHunter.toFixed(1)} units from a held ball`);
  add('keepers still catch what they should', km.stats[0].saves + km.stats[1].saves > 0, `saves=${km.stats[0].saves}+${km.stats[1].saves} in that match`);

  // and at the live step (1/120, the one the real game runs on, where
  // a thrown ball moves half a unit a step and the old catch gathered
  // every single throw back): a forced hold must end in a throw that
  // stays thrown
  const fm = new Match({ seed: 5, windBand: 'calm', humanTeam: -1, audio: null });
  const hk = fm.squads[0][0];
  fm.ball.owner = hk; hk.holdBallT = 0.05; hk.state = 'hold';
  let thrown = false, gatheredBack = false;
  for (let i = 0; i < 360 && !gatheredBack; i++) {
    fm.update(1 / 120);
    if (!thrown && fm.ball.strikeKind === 'punt' && !fm.ball.owner) thrown = true;
    else if (thrown && fm.ball.owner === hk) gatheredBack = true;
  }
  add('at the live step her throw stays thrown', thrown && !gatheredBack, `thrown=${thrown} gathered straight back=${gatheredBack}`);

  // the wind, isolated: the same lob struck with and without a gusty crosswind
  const flight = (withWind) => {
    const wind = withWind ? new HarbourWind('gusty', 5) : null;
    if (wind) { wind.angle = Math.PI / 2; wind.strength = 8; }
    const b = new Ball();
    b.x = 30; b.y = 34;
    b.strike(88, 34, 55, 3.4, 'lob', null);
    for (let i = 0; i < 900 && (b.z > 0 || i < 3); i++) b.update(1 / 120, wind);
    return b.y;
  };
  const dev = Math.abs(flight(true) - flight(false));
  add('an airborne ball bends over 2 units in the wind', dev > 2, `deviation=${dev.toFixed(1)} units`);

  // legs: sprinting spends them, and spent legs are slower legs
  const fresh = new Player(0, { no: 9, name: 'TEST MAN', role: 'FWD', home: [60, 34] });
  const spent = new Player(0, { no: 9, name: 'TEST MAN', role: 'FWD', home: [60, 34] });
  spent.state = 'sprint';
  spent.drainStamina(2, 1);
  add('two seconds of sprint drains over 10 stamina', 100 - spent.stamina > 10, `drained=${(100 - spent.stamina).toFixed(0)}`);
  spent.stamina = 10;
  fresh.state = 'run'; spent.state = 'run';
  add('a tired player is slower than a fresh one', spent.topSpeed() < fresh.topSpeed(), `${spent.topSpeed().toFixed(1)} vs ${fresh.topSpeed().toFixed(1)}`);

  // the tactic cards change the numbers they name
  const m2 = new Match({ seed: 4, windBand: 'calm', humanTeam: -1, audio: null });
  const before = m2.squads[0][2].stamina;
  m2.applyTactic(0, 'hold');
  add('HOLD SHAPE banks +15 stamina at once', Math.abs(m2.squads[0][2].stamina - Math.min(100, before + TACTICS.hold.recoverPlus)) < 0.01, `${before} -> ${m2.squads[0][2].stamina}`);
  add('PRESS HIGH multiplies pressure by 1.4', TACTICS.press.pressMult === 1.4 && TACTICS.allout.pushUp === 9, 'card numbers locked');

  // the dying light: the level only ever falls with the clock, from full
  // at kick-off to a quarter at the whistle
  const lm = new Match({ seed: 3, windBand: 'calm', humanTeam: -1, audio: null });
  const levels = [];
  for (let mins = 0; mins <= 90; mins += 10) {
    if (mins < 45) { lm.half = 1; lm.clockSec = mins; } else { lm.half = 2; lm.clockSec = mins - 45; }
    levels.push(lm.lightLevel());
  }
  add('light level falls monotonically with the clock',
    levels.every((v, i) => i === 0 || v <= levels[i - 1] + 1e-9) && Math.abs(levels[0] - 1) < 1e-9 && levels[levels.length - 1] <= 0.3,
    levels.map((v) => v.toFixed(2)).join(' > '));

  // and the rendered roof proves it: the same scene painted at kick-off and
  // in the last minute — the pitch measurably darker, a man still standing
  // out of the dark he plays in
  const oc = document.createElement('canvas');
  oc.width = 1280; oc.height = 800;
  const octx = oc.getContext('2d', { willReadFrequently: true });
  const crowdT = new Crowd(4);
  const meanLum = (img, x0, y0, x1, y1) => {
    let sum = 0, n = 0;
    for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) {
      const i = (y * 1280 + x) * 4;
      sum += 0.2126 * img[i] + 0.7152 * img[i + 1] + 0.0722 * img[i + 2];
      n++;
    }
    return sum / n;
  };
  const early = new Match({ seed: 3, windBand: 'calm', humanTeam: -1, audio: null });
  drawScene(octx, early, crowdT, 0);
  const lumEarly = meanLum(octx.getImageData(0, 0, 1280, 800).data, 240, 280, 1040, 680);
  const late = new Match({ seed: 3, windBand: 'calm', humanTeam: -1, audio: null });
  late.half = 2; late.clockSec = 44.4;
  drawScene(octx, late, crowdT, 0);
  const imgLate = octx.getImageData(0, 0, 1280, 800).data;
  const lumLate = meanLum(imgLate, 240, 280, 1040, 680);
  add('the dying light is measurably darker at the end', lumLate < lumEarly * 0.74,
    `pitch luminance ${lumEarly.toFixed(1)} -> ${lumLate.toFixed(1)}`);
  const pp = project(late.squads[0][3].x, late.squads[0][3].y);
  const lumMan = meanLum(imgLate, Math.round(pp.x) - 14, Math.round(pp.y) - 34, Math.round(pp.x) + 14, Math.round(pp.y) + 4);
  const lumLocal = meanLum(imgLate, Math.round(pp.x) - 14, Math.round(pp.y) + 96, Math.round(pp.x) + 14, Math.round(pp.y) + 134);
  add('a player still stands out of the dark', lumMan > lumLocal * 1.35,
    `man ${lumMan.toFixed(1)} vs the turf beside him ${lumLocal.toFixed(1)}`);

  const pass = checks.every((c) => c.pass);
  window.__testResult = { pass, checks };
  document.title = pass ? 'SELFTEST PASS' : 'SELFTEST FAIL';
}

// a small window in, for the playtest harness and for Cio's own debugging
