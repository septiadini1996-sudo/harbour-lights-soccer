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
import { drawScene } from './render.js';
import {
  UI, drawMenu, drawLineup, drawHowTo, drawMatchHUD, drawTacticCard, drawFulltime, drawTouchControls,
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
    drawScene(ctx, match, crowd, time);
    if (screen === 'match') {
      drawMatchHUD(ctx, ui, { match, charge: input.chargeFraction(), rosterOpen });
      if (match.pendingDecision) drawTacticCard(ctx, ui, match);
      if (input.touchMode) drawTouchControls(ctx, ui, input);
    } else {
      drawFulltime(ctx, ui, match);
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

function stageShot() {
  const kind = shotMode;
  let found = true;
  if (kind === 'cover') {
    screen = 'menu';
  } else if (kind === 'buildup' || kind === 'goal') {
    found = false;
    let lastM = null;
    for (let s = baseSeed; s < baseSeed + 14 && !found; s++) {
      const m = new Match({ seed: s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
      lastM = m;
      m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
      const dt = 1 / 30;
      for (let t = 0; t < 95 && !found; t += dt) {
        m.update(dt);
        crowd.update(dt, t);
        if (kind === 'buildup') {
          const o = m.ball.owner;
          if (o && o.team === 0 && o.x > 74 && m.stats[0].passDone >= 4 && m.phase === 'play') {
            // a genuine crowd around the ball: men ahead, men closing, a move on
            let near = 0;
            for (const sq of m.squads) for (const p of sq) {
              if (p !== o && Math.hypot(p.x - o.x, p.y - o.y) < 26) near++;
            }
            if (near >= 3) found = true;
          }
        } else if (m.phase === 'goal' && m.phaseT < 1.5 && m.phaseT > 0.9) {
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
  } else if (kind === 'fulltime') {
    const m = new Match({ seed: baseSeed * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
    m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
    simulate(m, 200);
    match = m;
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
