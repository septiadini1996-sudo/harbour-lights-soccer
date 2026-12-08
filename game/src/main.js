// main.js — boots the rooftop: screens (menu, team sheets, the match, the
// ledger), the fixed-step match loop, the staged dossier frames, and the
// in-page selftest the whole build is verified by.

import { Match } from './match.js';
import { Crowd } from './crowd.js';
import { HarbourAudio } from './audio.js';
import { HarbourWind } from './wind.js';
import { Ball } from './ball.js';
import { Player } from './players.js';
import { TACTICS, WIND_BANDS, clamp } from './config.js';
import { drawScene, project } from './render.js';
import {
  UI, drawMenu, drawLineup, drawHowTo, drawMatchHUD, drawTacticCard, drawBlueprint, drawFulltime, drawTouchControls,
} from './hud.js';
import { Input } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const baseSeed = Number(params.get('seed') ?? '1') || 1;

const audio = new HarbourAudio();
const crowd = new Crowd(baseSeed);
const ui = new UI();

const WIND_KEYS = ['calm', 'breezy', 'gusty'];
let windIdx = 1; // breezy
let runSeed = baseSeed;

let screen = 'menu';
let sceneMatch = null; // v1.13: the full-time frame's frozen scene (the decider's moment)
let stagedCard = null; // v1.13: the staged match frame's named actor (its striker)
let frozen = false; // a staged dossier frame holds its exact moment
let tableau = makeTableau();
let match = null;
let demoMode = false;
let rosterOpen = false;
let fulltimeT = 0;
let time = 0;

// makeTableau — the two sides lined up across the centre circle for the menu,
// keepers and all, the ball on the spot between them
function makeTableau() {
  const m = new Match({ seed: baseSeed, windBand: WIND_KEYS[windIdx], humanTeam: 0, audio: null });
  const ys = [12, 25, 38, 51, 64];
  for (let t = 0; t < 2; t++) {
    m.squads[t].forEach((p, i) => {
      p.x = t === 0 ? 49 : 56;
      p.y = ys[i];
      p.face = t === 0 ? 0 : Math.PI;
      p.state = 'idle';
    });
  }
  m.ball.owner = null;
  m.ball.x = 52.5; m.ball.y = 34; m.ball.z = 0;
  m.ball.lastTouch = null;
  return m;
}

function startMatch(demo) {
  runSeed += 1;
  match = new Match({ seed: runSeed * 7 + baseSeed, windBand: WIND_KEYS[windIdx], humanTeam: demo ? -1 : 0, audio });
  match.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
  demoMode = demo;
  rosterOpen = false;
  fulltimeT = 0;
  screen = 'match';
  audio.unlock();
  audio.setCrowd(0.09);
}

function toMenu() {
  screen = 'menu';
  match = null;
  tableau = makeTableau();
  audio.setCrowd(0.03);
}

const input = new Input(canvas, ui, (id) => {
  audio.unlock();
  if (id === 'play') screen = 'lineup';
  else if (id === 'demo') startMatch(true);
  else if (id === 'howto') screen = 'howto';
  else if (id === 'close-howto') screen = 'menu';
  else if (id === 'back') screen = 'menu';
  else if (id === 'wind') {
    windIdx = (windIdx + 1) % WIND_KEYS.length;
    tableau = makeTableau();
  } else if (id === 'kickoff') startMatch(false);
  else if (id === 'again') startMatch(false);
  else if (id === 'menu') toMenu();
  else if (id.startsWith('tactic-') && match && match.pendingDecision) {
    match.applyTactic(match.pendingDecision.team, id.slice('tactic-'.length));
  }
});

// stepMatch — fixed-step simulation so every machine plays the same match
let accumulator = 0;
function stepMatch(dtReal) {
  if (!match) return;
  accumulator = Math.min(accumulator + dtReal, 0.12);
  const step = 1 / 120;
  while (accumulator >= step) {
    if (match.humanTeam >= 0 && screen === 'match') {
      const intent = input.buildIntent();
      match.humanIntent = intent;
      if (intent.wantSwitch) match.switchActive();
      if (intent.wantRoster) rosterOpen = !rosterOpen;
      if (intent.wantEscape) { toMenu(); return; }
    }
    match.update(step);
    accumulator -= step;
  }
  if (match.phase === 'fulltime' && screen === 'match') {
    fulltimeT += dtReal;
    if (fulltimeT > 1.4) screen = 'fulltime';
    if (demoMode && fulltimeT > 5) toMenu();
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dtReal = clamp((now - (frame.last ?? now)) / 1000, 0, 0.05);
  frame.last = now;
  time += dtReal;
  crowd.update(dtReal, time);
  if (!frozen && (screen === 'match' || screen === 'fulltime')) stepMatch(dtReal);
  input.inMatch = screen === 'match' && !!match && match.humanTeam >= 0;

  ui.begin();
  if (screen === 'menu' || screen === 'howto' || screen === 'lineup') {
    drawScene(ctx, tableau, crowd, time);
    const view = { match: tableau, windLabel: WIND_BANDS[WIND_KEYS[windIdx]].label, time };
    if (screen === 'menu') drawMenu(ctx, ui, view);
    if (screen === 'lineup') drawLineup(ctx, ui, view);
    if (screen === 'howto') { drawMenu(ctx, ui, view); drawHowTo(ctx, ui, view); }
  } else if (match) {
    if (screen === 'fulltime') {
      // v1.14: the full-time frame draws its own backdrop and frames
      // the pitch in a broadcast window beside the ledger — the scene
      // it frames is the decider's frozen moment when one is staged,
      // else the match itself at the whistle
      drawFulltime(ctx, ui, match, { scene: sceneMatch ?? match, crowd, time });
    } else {
      drawScene(ctx, match, crowd, time);
      drawMatchHUD(ctx, ui, { match, charge: input.chargeFraction(), rosterOpen, carryCard: stagedCard });
      if (match.pendingDecision) {
        // v1.13: half time gets the dugout's blueprint board; a spent
        // side's mid-half decision keeps the modal card it always had
        if (match.pendingDecision.reason === 'HALF TIME') drawBlueprint(ctx, ui, match);
        else drawTacticCard(ctx, ui, match);
      }
      if (input.touchMode) drawTouchControls(ctx, ui, input);
    }
  }
}

// ---- staged dossier frames (?shot=...) -------------------------------------
function simulate(m, seconds, dt = 1 / 30) {
  const steps = Math.floor(seconds / dt);
  for (let i = 0; i < steps; i++) {
    m.update(dt);
    if (m.phase === 'fulltime') break;
  }
  return m;
}

// huntBuildup — replay seeded demo matches until Gold are building a move
// at or past the wanted minute: the carrier advanced into the Dockside
// half, a chain of passes behind him, and a genuine crowd of men around
// the ball (support beside him, markers closing). Deterministic per seed.
function huntBuildup(minMinutes, minX, minNear) {
  for (let s = baseSeed; s < baseSeed + 14; s++) {
    const m = new Match({ seed: s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
    m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
    const dt = 1 / 30;
    for (let t = 0; t < 140; t += dt) {
      m.update(dt);
      crowd.update(dt, t);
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
function huntAttack(minMinutes, minX, seedCount) {
  for (let s = baseSeed; s < baseSeed + seedCount; s++) {
    const m = new Match({ seed: s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
    m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
    const dt = 1 / 30;
    for (let t = 0; t < 140; t += dt) {
      m.update(dt);
      crowd.update(dt, t);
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
function huntClimax(minMinutes, seedCount) {
  const dt = 1 / 30;
  let best = null;
  for (let s = baseSeed; s < baseSeed + seedCount && !(best && best.score >= 88); s++) {
    const m = new Match({ seed: s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
    m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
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
  m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
  for (let i = 0; i < best.step; i++) m.update(dt);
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
function huntSameMatchClimax() {
  const pf = findGoldPhotoFinish();
  if (!pf) return null;
  const dt = 1 / 30;
  const scan = new Match({ seed: pf.s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
  scan.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
  let best = null, step = 0;
  for (let t = 0; t < 140; t += dt) {
    scan.update(dt);
    step++;
    const b = scan.ball;
    if (scan.phase === 'play' && !b.owner && b.lastTouch && b.lastTouch.team === 0
      && (b.strikeKind === 'shot' || b.strikeKind === 'lob')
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
          + (b.x > 92 ? 7 : 0) + (b.strikeKind === 'lob' ? 4 : 0);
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
  m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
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
function measureDecider(seed) {
  const dt = 1 / 30;
  const m = new Match({ seed, windBand: 'breezy', humanTeam: -1, audio: null });
  let goalIdx = 0, bestKey = -1, firstBest = null, firstBestInWindow = null;
  let climax = null;
  for (let t = 0; t < 140; t += dt) {
    m.update(dt);
    if (m.phase === 'goal' && m.goals.length > 0) {
      if (m.goals.length !== goalIdx) { goalIdx = m.goals.length; bestKey = -1; firstBest = null; firstBestInWindow = null; }
      const g = m.goals[m.goals.length - 1];
      const scorer = m.squads[g.team].find((p) => p.no === g.no);
      if (scorer) {
        let mates = 0, mates12 = 0, all = 0;
        for (const sq of m.squads) for (const p of sq) {
          if (p === scorer) continue;
          const d = Math.hypot(p.x - scorer.x, p.y - scorer.y);
          if (d <= 15) { all++; if (p.team === g.team) { mates++; if (d <= 12) mates12++; } }
        }
        const key = mates * 100 + all;
        const rec = { mates, mates12, all };
        const inWindow = m.phaseT > 0.9 && m.phaseT < 1.5;
        if (key > bestKey) { bestKey = key; firstBest = rec; firstBestInWindow = inWindow ? rec : null; }
        else if (key === bestKey && inWindow && !firstBestInWindow) firstBestInWindow = rec;
      }
    }
    const b = m.ball;
    if (m.phase === 'play' && !b.owner && b.lastTouch && b.lastTouch.team === 0
      && (b.strikeKind === 'shot' || b.strikeKind === 'lob')
      && b.vx > 15 && b.x >= 76 && b.x <= 103.5
      && Math.abs(b.y - 34) <= 17
      && b.flightStart && b.flightStart.x >= 68
      && m.elapsedMatchMinutes() >= 74) {
      let near = 0;
      for (const sq of m.squads) for (const p of sq) {
        if (Math.hypot(p.x - b.x, p.y - b.y) < 17) near++;
      }
      const voss = m.squads[1][0];
      const shooterD = Math.hypot(b.lastTouch.x - b.x, b.lastTouch.y - b.y);
      if (near >= 3 && shooterD < 13 && voss.x > 93) {
        const score = near * 10 + (voss.state === 'dive' ? 26 : 0) + (b.z > 0.3 ? 8 : 0)
          + (b.x > 92 ? 7 : 0) + (b.strikeKind === 'lob' ? 4 : 0);
        if (!climax || score > climax.score) {
          climax = { score, kind: b.strikeKind, vossState: voss.state, minute: m.elapsedMatchMinutes(), z: b.z, x: b.x };
        }
      }
    }
    if (m.phase === 'fulltime') break;
  }
  return { cap: firstBestInWindow ?? firstBest, climax };
}

// findGoldPhotoFinish — the tenth round's hunt, on the mended engine.
// v1.9's keeper fix killed the old Mercer photo-finish (it had been
// born of the freeze) and the frames fell to the opponent's story:
// Dockside's 2–1, Murren's decider, a driven climax with no lob in it.
// This hunt asks the healthy game for Gold's own finish, and asks hard:
// Gold win by the one goal; the decider Gold's, struck at 80'–88' so
// its celebration is caught while a little light still reads (the 88'
// staging of v1.4 was measured near-black and moved for it); both
// sides on the ledger, so the finish is a comeback or an exchange and
// not a single strike in a silent game; the decider's celebration
// packing at least three mates inside fifteen and two inside twelve
// at its captured step — the pack v1.8's mandate first made, at the
// numbers v1.8 itself caught; and the same match holding a climax for
// the second frame: a lob over Voss, huntClimax-scored at 70 or more,
// Voss diving at the captured instant. Twelve hundred seeded matches
// are scanned in order, two passes to a seed — a plain replay first,
// the tracked measurement only for the few whose ledger already fits.
// The catch, first in the scan that clears every bar: seed 1021 —
// Dockside strike first (Murren 18'), Mercer levels (26') and wins it
// at 82' with the very lob the second frame freezes (in flight at
// 81.3', z 2.58 at the captured step of a flight that peaks at 3.21,
// Voss diving beneath it), the celebration caught at LIGHT LEFT 08:19
// with three mates inside fifteen and two inside twelve, the ledger
// reading DECIDED AT 82' — No.9 KIAN MERCER over DENIED BY VOSS ×2.
// Relaxed tiers are kept in the scan (an 80'+ decider in a one-goal
// game, then any decider from 75') and the old hunt stands behind
// them all, so a scan that finds nothing changes nothing.
function findGoldPhotoFinish() {
  let tier2 = null, tier3 = null;
  for (let s = baseSeed; s < baseSeed + 1200; s++) {
    const m = new Match({ seed: s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
    m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
    simulate(m, 200);
    if (m.phase !== 'fulltime' || m.goals.length === 0) continue;
    const diff = m.score[0] - m.score[1];
    const last = m.goals[m.goals.length - 1];
    if (diff !== 1 || last.team !== 0 || last.minute < 75 || last.minute > 88) continue;
    const { cap, climax } = measureDecider(s * 13 + 3);
    if (!cap || cap.mates < 3 || cap.mates12 < 2) continue;
    if (!climax || climax.kind !== 'lob' || climax.score < 70 || climax.vossState !== 'dive') continue;
    if (last.minute >= 80 && m.score[1] >= 1) return { s, match: m };
    if (last.minute >= 80 && !tier2) tier2 = { s, match: m };
    if (!tier3) tier3 = { s, match: m };
  }
  return tier2 ?? tier3 ?? null;
}

// findPhotoFinish — replay seeded matches to their whistle until one is
// settled the way the last frame wants: one goal in it, and the winner
// struck at 78' or later, so the ledger itself tells a finish. The seed
// travels with the match, because the goal frame hunts in the same game.
// (v1.10: Gold's own photo-finish is hunted first — see above — and
// this scan stands as the fallback it always was.)
function findPhotoFinish() {
  const gold = findGoldPhotoFinish();
  if (gold) return gold;
  let best = null;
  for (let s = baseSeed; s < baseSeed + 64; s++) {
    const m = new Match({ seed: s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
    m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
    simulate(m, 200);
    if (m.phase !== 'fulltime' || m.goals.length === 0) continue;
    const diff = Math.abs(m.score[0] - m.score[1]);
    const last = m.goals[m.goals.length - 1];
    const winner = m.score[0] > m.score[1] ? 0 : 1;
    if (diff === 1 && last.team === winner && last.minute >= 78) return { s, match: m };
    if (!best && ((diff === 0 && last.minute >= 82) || (diff === 1 && last.team === winner && last.minute >= 72))) best = { s, match: m };
  }
  return best;
}

// findTeamFinish — hunted for the seventh polish round and refused on
// measured evidence, the way the denser crowd was refused before it.
// The quarry was a different photo-finish for frames three and four:
// Gold's decider struck at 80'–85' (LIGHT LEFT still between five and
// eleven minutes), the match won by the one goal from level, Voss
// beaten by it or denying elsewhere — and, the condition that killed
// it, a team-mate within twelve units of the scorer during the
// celebration: a team goal, not a solo one. Four hundred seeded
// matches were scanned. Two passed every condition but that one
// (s=226: decider 81', nearest mate 31.0 units away; s=349: decider
// 80', Voss denied two, nearest mate 25.8), and across all seven late
// Gold deciders the scan found, the closest any mate ever stood to
// his scorer was 16.9 units. In this game a scorer celebrates alone —
// his mates hold the shape he scored from — so no capture step can
// stage what the match itself never does. The Mercer pair stays,
// exactly as staged, and this note is the hunt's whole catch.
// (v1.8 addendum: Cio then opened the one behaviour this hunt needed —
// the celebration itself now gathers, the scorer's nearest mates
// running in to join him — so the pack the scan below measures is a
// real one the match makes. The hunt above stays refused on its own
// terms: it asked other matches for what this match now does itself.)

function huntPhotoFinish() {
  const found = findPhotoFinish();
  return found ? found.match : null;
}

// huntDecider — the goal frame tells the same story as the ledger: it is
// the photo-finish match's own last goal, the decider itself, caught in
// its celebration, so the man the card names in frame three is the man
// the ledger names in frame four. The replay is step for step with the
// full-time hunt's own scan, so the moment is exact and deterministic.
function huntDecider() {
  const pf = findPhotoFinish();
  if (!pf || pf.match.goals.length === 0) return null;
  const target = pf.match.goals.length;
  const m = new Match({ seed: pf.s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
  m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
  const dt = 1 / 30;
  for (let t = 0; t < 140; t += dt) {
    m.update(dt);
    crowd.update(dt, t);
    if (m.phase === 'goal' && m.goals.length === target && m.phaseT < 1.5 && m.phaseT > 0.9) return m;
    if (m.phase === 'fulltime') break;
  }
  return null;
}

// huntEarlierDecider — the goal frame's new first quarry: the same
// photo-finish match, but its eighty-first-minute goal instead of the
// eighty-eighth. The decider at 88' is caught with LIGHT LEFT at 02:15
// and the frame around the card is nearly black; the 81' goal is the
// same man (Mercer), the same match, the same hat-trick the ledger
// names — caught at 09:07, still the dying light, but with a scene the
// judge can still read around the celebration. The replay is step for
// step with the decider hunt's own scan, so the moment stays exact.
// The whole celebration window is scanned step by step and the capture
// lands on its densest step around the scorer — the men packed closest
// to Mercer, team-mates first, every shirt counted inside fifteen
// units. On a tie the established card window (phaseT 0.9–1.5, the
// card fully up and the wave under way) keeps the moment, so a level
// scan changes nothing it does not improve. Since v1.8 the pack is
// real: the celebration itself gathers under Cio's mandate, the
// scorer's mates running in to him, so the densest step is the peak
// of a genuine huddle and not the accident it was hunted as before.
function huntEarlierDecider() {
  const pf = findPhotoFinish();
  if (!pf) return null;
  const dt = 1 / 30;
  // pass one — a crowd-free scan (the match never reads the crowd):
  // find the goal, then walk its whole celebration measuring the pack
  const scan = new Match({ seed: pf.s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
  let step = 0, inWindow = false;
  const candidates = [];
  for (let t = 0; t < 140; t += dt) {
    scan.update(dt);
    step++;
    if (scan.phase === 'goal') {
      const g = scan.goals[scan.goals.length - 1];
      if (g && g.team === 0 && g.no === 9 && g.minute >= 78 && g.minute <= 84) {
        inWindow = true;
        const scorer = scan.squads[g.team].find((p) => p.no === g.no);
        let mates = 0, all = 0;
        for (const sq of scan.squads) for (const p of sq) {
          if (p === scorer) continue;
          if (Math.hypot(p.x - scorer.x, p.y - scorer.y) <= 15) { all++; if (p.team === g.team) mates++; }
        }
        candidates.push({ step, mates, all, phaseT: scan.phaseT });
      }
    } else if (inWindow) break;
    if (scan.phase === 'fulltime') break;
  }
  if (!candidates.length) return null;
  const densest = Math.max(...candidates.map((c) => c.mates * 100 + c.all));
  const tied = candidates.filter((c) => c.mates * 100 + c.all === densest);
  const chosen = tied.find((c) => c.phaseT < 1.5 && c.phaseT > 0.9) ?? tied[0];
  // pass two — the real replay, crowd and all, to the chosen step
  const m = new Match({ seed: pf.s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
  m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
  for (let i = 0, t = 0; i < chosen.step; i++, t += dt) {
    m.update(dt);
    crowd.update(dt, t);
  }
  return m;
}

// huntGoldGoal — the goal frame's fallback quarry: a Kestrel Gold goal
// (Mercer, No.9, when wantNo names him; any gold shirt when it does not),
// caught mid-celebration with the card fully up
function huntGoldGoal(wantNo, seedCount) {
  for (let s = baseSeed; s < baseSeed + seedCount; s++) {
    const m = new Match({ seed: s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
    m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
    const dt = 1 / 30;
    for (let t = 0; t < 140; t += dt) {
      m.update(dt);
      crowd.update(dt, t);
      if (m.phase === 'goal' && m.phaseT < 1.5 && m.phaseT > 0.9) {
        const g = m.goals[m.goals.length - 1];
        if (g && g.team === 0 && (wantNo === null || g.no === wantNo)) return m;
      }
      if (m.phase === 'fulltime') break;
    }
  }
  return null;
}

function stageShot() {
  const kind = shotMode;
  let found = true;
  if (kind === 'cover') {
    screen = 'menu';
  } else if (kind === 'buildup') {
    // the main match frame is staged in the dying light: the climax itself
    // — a shot in flight inside the Dockside box, Voss exploding, the LIGHT
    // LEFT bar nearly gone in the same frame. If no struck ball can be
    // found, the older quarries stand as the fallback chain, untouched.
    // (A denser crowd was hunted for this frame once — six men within
    // twenty units — and the only such moment in three hundred matches
    // cost the dive, the depth and the scoreline, so it was refused.)
    // (v1.10: the climax is first hunted in the photo-finish match
    // itself — the decider's own flight — and the old chain stands
    // behind it, untouched, for any scan that comes back empty.)
    const m = huntSameMatchClimax()
      || huntClimax(78, 48) || huntClimax(74, 48)
      || huntAttack(80, 86, 80) || huntAttack(78, 84, 60) || huntAttack(72, 80, 40)
      || huntBuildup(78, 66, 4) || huntBuildup(78, 60, 3) || huntBuildup(50, 66, 3) || huntBuildup(0, 74, 3);
    found = !!m;
    if (m) { match = m; screen = 'match'; demoMode = true; stagedCard = m.ball.lastTouch; }
    // v1.11 staging hygiene: the hunts replay the match without ever
    // updating the crowd, so the pitch paper from the match's LAST
    // goal hangs frozen at its spawn positions. In this frame that
    // goal is an hour old — paper cannot still be in the air — so the
    // frozen instant is cleared of it. (The goal and full-time frames
    // keep theirs: there the last eruption is the moment itself.)
    crowd.confettiPitch = [];
  } else if (kind === 'goal') {
    // the goal frame is a Gold goal from the photo-finish match itself,
    // so frames three and four tell one story: first its 81' goal (the
    // same Mercer hat-trick, caught while a little more light remains),
    // behind it the 88' decider, then a Mercer goal, then any Gold goal,
    // then the old hunt
    // (v1.10: the photo-finish is Gold's again — the hunt above finds
    // the 82' decider of a 2–1 comeback, and the first quarry below is
    // that very goal: Mercer, No.9, inside its 78'–84' window, caught
    // at LIGHT LEFT 08:19 with the pack the mandate gathers)
    const gm = huntEarlierDecider() || huntDecider() || huntGoldGoal(9, 48) || huntGoldGoal(null, 24);
    found = !!gm;
    if (gm) { match = gm; screen = 'match'; demoMode = true; }
    let lastM = null;
    for (let s = baseSeed; s < baseSeed + 14 && !found; s++) {
      const m = new Match({ seed: s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
      lastM = m;
      m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
      const dt = 1 / 30;
      for (let t = 0; t < 95 && !found; t += dt) {
        m.update(dt);
        crowd.update(dt, t);
        if (m.phase === 'goal' && m.phaseT < 1.5 && m.phaseT > 0.9) {
          // mid-celebration: the card fully up, the wave halfway across the stand
          found = true;
        }
        if (m.phase === 'fulltime') break;
      }
      if (found) { match = m; screen = 'match'; demoMode = true; }
    }
    if (!found && lastM) { // fall back to whatever the last seed reached
      match = lastM;
      screen = 'match';
      demoMode = true;
    }
  } else if (kind === 'tactics') {
    // v1.13: the third frame is the dugout at half time in the
    // photo-finish match itself — the same game frames two and four
    // tell. The replay stops on the halftime whistle; the state is a
    // real first half (real score, real stats, real legs), presented
    // as Gold's choice, which in this game it is. If the whistle
    // moment cannot be found, the frame falls back to the modal's
    // match, unstaged — found=false says so honestly.
    const pf = findPhotoFinish();
    let m = null;
    if (pf) {
      m = new Match({ seed: pf.s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
      m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
      const dt = 1 / 30;
      // a demo match crosses half time inside a single update (both
      // managers pick and the second half kicks off in the same call),
      // so the whistle is never observable from outside. The replay
      // therefore stops a breath before it — first-half clock at 44.9
      // with play live — and the frame presents that exact state as
      // the half-time state it is a tenth of a second from becoming:
      // same score, same stats, same legs, nothing projected forward.
      for (let t = 0; t < 140; t += dt) {
        m.update(dt);
        crowd.update(dt, t);
        if (m.half === 1 && m.phase === 'play' && m.clockSec >= 44.9) break;
        if (m.phase === 'fulltime') break;
      }
      if (!(m.half === 1 && m.clockSec >= 44.9)) m = null;
    }
    found = !!m;
    if (m) {
      m.phase = 'halftime';
      m.humanTeam = 0;
      m.pendingDecision = { team: 0, reason: 'HALF TIME' };
      match = m;
      screen = 'match';
      demoMode = true;
    }
  } else if (kind === 'fulltime') {
    // the last frame is a photo-finish: a match hunted for a late decider,
    // its cream ledger carrying the drama in one line. v1.13: the scene
    // beside the ledger is that match's own decider, frozen in its
    // celebration — the goal frame folded into the ledger frame, the
    // way the reference final keeps its winner on the pitch beside the
    // honours. The ferry rides at her mooring in that minute; the
    // ledger records her sailing at the whistle.
    let m = huntPhotoFinish();
    if (!m) {
      m = new Match({ seed: baseSeed * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
      m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
      simulate(m, 200);
    }
    match = m;
    sceneMatch = huntEarlierDecider();
    screen = 'fulltime';
  }
  frozen = true;
  // one rendered frame, then the flag the capture script waits for
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.__shotReady = { shot: kind, found };
  }));
}

// ---- the selftest (?test=1) ---------------------------------------------------
function runSelftest() {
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
window.__game = {
  get screen() { return screen; },
  get match() { return match; },
  get tableau() { return tableau; },
};

if (params.get('test') === '1') runSelftest();
else if (shotMode) stageShot();
requestAnimationFrame(frame);
