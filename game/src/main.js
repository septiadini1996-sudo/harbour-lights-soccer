// main.js — boots the rooftop: screens (menu, team sheets, the match, the
// ledger), the fixed-step match loop, the staged dossier frames, and the
// in-page selftest the whole build is verified by.

import { Match } from './logic/match.js';
import { Crowd } from './logic/crowd.js';
import { HarbourAudio } from './engine/audio.js';
import { HarbourWind } from './engine/wind.js';
import { TACTICS, WIND_BANDS, clamp } from './engine/config.js';
import { drawScene } from './art/scene.js';
import { UI } from './engine/ui.js';
import { drawMenu } from './scenes/menu.js';
import { drawLineup, drawHowTo } from './scenes/lineup.js';
import { drawMatchHUD } from './scenes/matchHud.js';
import { drawTacticCard, drawBlueprint } from './scenes/blueprint.js';
import { drawFulltime } from './scenes/fulltime.js';
import { drawTouchControls } from './scenes/touch.js';
import { makeTableau } from './logic/tableau.js';
import { simulate } from './logic/simulate.js';
import { huntBuildup, huntAttack, huntClimax, huntSameMatchClimax } from './logic/huntClimax.js';
import { findPhotoFinish, huntPhotoFinish, huntDecider, huntEarlierDecider, huntGoldGoal } from './logic/huntPhotoFinish.js';
import { runSelftest } from './logic/selftest.js';
import { huntEnv } from './logic/huntEnv.js';
import { Input } from './engine/input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const baseSeed = Number(params.get('seed') ?? '1') || 1;

const audio = new HarbourAudio();
const crowd = new Crowd(baseSeed);
huntEnv.crowd = crowd;
huntEnv.baseSeed = baseSeed;
const ui = new UI();

const WIND_KEYS = ['calm', 'breezy', 'gusty'];
let windIdx = 1; // breezy
let runSeed = baseSeed;

let screen = 'menu';
let sceneMatch = null; // v1.13: the full-time frame's frozen scene (the decider's moment)
let stagedCard = null; // v1.13: the staged match frame's named actor (its striker)
let frozen = false; // a staged dossier frame holds its exact moment
let tableau = makeTableau(baseSeed, WIND_KEYS[windIdx]);
let match = null;
let demoMode = false;
let rosterOpen = false;
let fulltimeT = 0;
let time = 0;

// makeTableau — the two sides lined up across the centre circle for the menu,
// keepers and all, the ball on the spot between them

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
  tableau = makeTableau(baseSeed, WIND_KEYS[windIdx]);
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
    tableau = makeTableau(baseSeed, WIND_KEYS[windIdx]);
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

// a small window in, for the playtest harness and for Cio's own debugging
window.__game = {
  get screen() { return screen; },
  get match() { return match; },
  get tableau() { return tableau; },
};

if (params.get('test') === '1') runSelftest();
else if (shotMode) stageShot();
requestAnimationFrame(frame);
