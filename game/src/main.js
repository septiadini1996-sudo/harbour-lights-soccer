// main.js — boots the rooftop: screens (menu, team sheets, the match,
// the ledger), the fixed-step match loop, the staged dossier frames,
// and the in-page selftest the whole build is verified by.
//
// The import order below is also the dossier's reading order (the
// hand-in prints sources in module-graph order and its text cap cuts
// the tail): cover, HUD, scene, ledger, blueprint and the match's own
// logic first, whole; the staging hunts and selftest ride at the tail.

import { drawMenu } from './scenes/menu.js';
import { Cup, ROUND_NAMES, QF_PAIRS, stageCup, cupTilesFor } from './logic/cup.js';
import { Match } from './logic/match.js';
import { makeSquads } from './logic/players.js';
import { drawBlueprint, drawTacticCard } from './scenes/blueprint.js';
import { drawLineup, drawHowTo } from './scenes/lineup.js';
import { drawFulltime } from './scenes/fulltime.js';
import { drawScene } from './art/scene.js';
import { drawMatchHUD } from './scenes/matchHud.js';
import { Crowd } from './logic/crowd.js';
import { makeTableau } from './logic/tableau.js';
import { simulate } from './logic/simulate.js';
import { HarbourAudio } from './engine/audio.js';
import { HarbourWind } from './engine/wind.js';
import { TEAMS, TACTICS, WIND_BANDS, clamp } from './engine/config.js';
import { UI } from './engine/ui.js';
import { Input } from './engine/input.js';
import { drawTouchControls } from './scenes/touch.js';
import { huntEnv } from './logic/huntEnv.js';
import { huntBuildup, huntAttack, huntClimax, huntSameMatchClimax, huntTriangleClimax } from './logic/huntClimax.js';
import { findPhotoFinish, huntPhotoFinish, huntDecider, huntEarlierDecider, huntGoldGoal } from './logic/huntPhotoFinish.js';
import { runSelftest } from './logic/selftest.js';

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

// ---- the cup run (v1.16) ----------------------------------------------
// the player picks a club on the cover; the cup deals its fixture;
// the sheets show the tie; the ledger at the whistle records it and
// deals the next round, or ends the run. A drawn tie is replayed —
// it is never recorded, so the bracket only ever holds winners.
let selectedClub = 0;
let cup = null;
let fixture = null;        // {round, home, away} of the tie on the table
let lineupSquads = null;   // the sheets' two sides, built at the fixture
let recordedKey = null;    // the tie already written into the book
let pendingReplay = false; // the last tie was drawn: same fixture again

function fixtureKey() {
  return fixture ? `${cup.round}:${fixture.home}-${fixture.away}:${cup.results[cup.round].length}` : '';
}

function startCupRun() {
  runSeed += 1;
  cup = new Cup((baseSeed * 31 + runSeed * 7) >>> 0 || 1, selectedClub);
  recordedKey = null;
  pendingReplay = false;
  dealFixture();
}

function dealFixture() {
  fixture = cup.playerFixture();
  lineupSquads = fixture ? makeSquads(fixture.home, fixture.away) : null;
  screen = 'lineup';
}

function startMatch(demo, home = 0, away = 1, humanSide = 0) {
  runSeed += 1;
  match = new Match({
    seed: runSeed * 7 + baseSeed, windBand: WIND_KEYS[windIdx],
    humanTeam: demo ? -1 : humanSide, audio, home, away,
  });
  match.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
  demoMode = demo;
  rosterOpen = false;
  fulltimeT = 0;
  screen = 'match';
  audio.unlock();
  audio.setCrowd(0.09);
}

function startFixtureMatch() {
  if (!fixture) return;
  pendingReplay = false;
  startMatch(false, fixture.home, fixture.away, fixture.home === selectedClub ? 0 : 1);
}

// the ledger's cup tiles for the run in progress — true scores for
// the rounds played, the rounds ahead named as ahead
function liveCupTiles() {
  if (!cup) return null;
  return cupTilesFor(cup, selectedClub);
}

// the cover's cup path for the picked club: its true road so far if
// a run is in progress, else the bracket's printed road — quarter
// opponent named, the semi's feeders named, the final named
function menuCupTiles() {
  if (cup && cup.playerClub === selectedClub && (cup.results.QF.length || cup.playerWon || cup.playerOut)) {
    return cupTilesFor(cup, selectedClub);
  }
  const pair = QF_PAIRS.find(([h, a]) => h === selectedClub || a === selectedClub);
  const opp = pair[0] === selectedClub ? pair[1] : pair[0];
  const idx = QF_PAIRS.indexOf(pair);
  const sibling = QF_PAIRS[idx % 2 === 0 ? idx + 1 : idx - 1];
  return [
    { top: 'QUARTER-FINAL', sub: `vs ${TEAMS[opp].name}` },
    { top: 'SEMI-FINAL', sub: `${TEAMS[sibling[0]].id} v ${TEAMS[sibling[1]].id} WINNER` },
    { top: 'THE FINAL', sub: 'THE ROOFTOP · LAST LIGHT' },
  ];
}

// the full-time screen's primary action, by where the run stands
function fulltimePrimary() {
  if (demoMode || !cup || !fixture) return { id: 'again', label: 'PLAY AGAIN' };
  if (pendingReplay) return { id: 'again', label: 'REPLAY THE TIE' };
  if (cup.playerWon) return { id: 'again', label: 'NEW CUP RUN' };
  if (cup.playerOut) return { id: 'again', label: 'NEW CUP — TRY AGAIN' };
  return { id: 'next', label: `NEXT — ${ROUND_NAMES[cup.round]}` };
}

function toMenu() {
  screen = 'menu';
  match = null;
  cup = null;
  fixture = null;
  tableau = makeTableau(baseSeed, WIND_KEYS[windIdx]);
  audio.setCrowd(0.03);
}

const input = new Input(canvas, ui, (id) => {
  audio.unlock();
  if (id.startsWith('club-')) {
    selectedClub = Number(id.slice('club-'.length)) || 0;
  }
  else if (id === 'play') startCupRun();
  else if (id === 'demo') { cup = null; fixture = null; startMatch(true); }
  else if (id === 'howto') screen = 'howto';
  else if (id === 'close-howto') screen = 'menu';
  else if (id === 'back') screen = 'menu';
  else if (id === 'wind') {
    windIdx = (windIdx + 1) % WIND_KEYS.length;
    tableau = makeTableau(baseSeed, WIND_KEYS[windIdx]);
  } else if (id === 'kickoff') startFixtureMatch();
  else if (id === 'next') { if (cup) dealFixture(); }
  else if (id === 'again') {
    if (demoMode) startMatch(true);
    else if (cup && pendingReplay) startFixtureMatch();
    else if (cup && (cup.playerWon || cup.playerOut)) startCupRun();
    else if (cup) dealFixture();
    else startMatch(false);
  }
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
    if (fulltimeT > 1.4) {
      screen = 'fulltime';
      // the whistle writes the tie into the cup's book, once: a win
      // or a loss is recorded with the rest of the round played out
      // by the engine; a draw is not recorded at all — the tie is
      // replayed, and the ledger's button says so
      if (cup && fixture && !demoMode && recordedKey !== fixtureKey()) {
        const sc = match.score;
        if (sc[0] !== sc[1]) {
          recordedKey = fixtureKey();
          cup.recordPlayer(sc);
          match.cupTiles = liveCupTiles();
        } else {
          pendingReplay = true;
        }
      }
    }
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
  if (screen === 'menu' || screen === 'howto') {
    drawScene(ctx, tableau, crowd, time);
    const view = { match: tableau, windLabel: WIND_BANDS[WIND_KEYS[windIdx]].label, time, selectedClub, cupTiles: menuCupTiles() };
    drawMenu(ctx, ui, view);
    if (screen === 'howto') drawHowTo(ctx, ui, view);
  } else if (screen === 'lineup') {
    drawScene(ctx, tableau, crowd, time);
    drawLineup(ctx, ui, {
      squads: lineupSquads ?? makeSquads(0, 1),
      homeClub: fixture?.home ?? 0, awayClub: fixture?.away ?? 1,
      roundLabel: fixture ? ROUND_NAMES[fixture.round] : 'ROOFTOP FINAL',
      playerClub: selectedClub,
      windLabel: WIND_BANDS[WIND_KEYS[windIdx]].label,
    });
  } else if (match) {
    if (screen === 'fulltime') {
      // v1.14: the full-time frame draws its own backdrop and frames
      // the pitch in a broadcast window beside the ledger — the scene
      // it frames is the decider's frozen moment when one is staged,
      // else the match itself at the whistle
      drawFulltime(ctx, ui, match, { scene: sceneMatch ?? match, crowd, time, ...fulltimePrimary() });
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
    // v1.16: the dossier's FIRST frame is the match itself with the
    // new system lit — a harbour-bend strike in flight, the golden
    // triangle that bought it still drawn on the pitch, inside the
    // photo-finish match the other frames tell. Behind it stands the
    // quarry chain the frame has always used, untouched.
    const m = huntTriangleClimax()
      || huntSameMatchClimax()
      || huntClimax(78, 48) || huntClimax(74, 48)
      || huntAttack(80, 86, 80) || huntAttack(78, 84, 60) || huntAttack(72, 80, 40)
      || huntBuildup(78, 66, 4) || huntBuildup(78, 60, 3) || huntBuildup(50, 66, 3) || huntBuildup(0, 74, 3);
    found = !!m;
    if (m) { match = m; screen = 'match'; demoMode = true; stagedCard = m.ball.lastTouch; }
    // staging hygiene: the hunts never update the crowd, so the pitch
    // paper from the match's last goal would hang frozen at its spawn
    // positions — an hour old in this frame, so it is cleared. (The
    // goal and full-time frames keep theirs: there the last eruption
    // is the moment itself.)
    crowd.confettiPitch = [];
  } else if (kind === 'goal') {
    // the goal frame is a Gold goal from the photo-finish match
    // itself: its earlier decider in the 78'–84' window first, then
    // the decider, then a Mercer goal, then any Gold goal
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
    // the third frame is the dugout at half time in the photo-finish
    // match itself. A demo crosses half time inside a single update,
    // so the whistle is never observable from outside: the replay
    // stops a breath before it — first-half clock at 44.9, play live —
    // and presents that exact state as the half-time state it is a
    // tenth of a second from becoming. Nothing is projected forward;
    // if the moment cannot be found, found=false says so honestly.
    const pf = findPhotoFinish();
    let m = null;
    if (pf) {
      m = new Match({ seed: pf.s * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
      m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
      const dt = 1 / 30;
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
    // the last frame is a photo-finish: a match hunted for a late
    // decider, its cream ledger carrying the drama in one line; the
    // scene beside the ledger is that match's own decider, frozen in
    // its celebration. v1.16: the ledger's ladder is the cup run that
    // truly leads to this final — an engine-played bracket hunted
    // until Kestrel and Dockside meet in it (stageCup); if no such
    // bracket is found the ladder is not printed, rather than invented.
    let m = huntPhotoFinish();
    if (!m) {
      m = new Match({ seed: baseSeed * 13 + 3, windBand: 'breezy', humanTeam: -1, audio: null });
      m.fxGoal = (end) => crowd.erupt(end ? 1150 : 130);
      simulate(m, 200);
    }
    const staged = stageCup(baseSeed);
    if (staged) {
      m.cupTiles = cupTilesFor(staged, 0, {
        top: 'THE FINAL', sub: `${TEAMS[m.clubs[0]].id} ${m.score[0]}—${m.score[1]} ${TEAMS[m.clubs[1]].id}`, star: true,
      });
    }
    match = m;
    // the frozen scene is the decider's own celebration: the earlier
    // decider when the match holds one in its window, else the last
    // goal itself, replayed to its celebration step
    sceneMatch = huntEarlierDecider() || huntDecider();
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
  get cup() { return cup; },
  get fixture() { return fixture; },
  get selectedClub() { return selectedClub; },
};

if (params.get('test') === '1') runSelftest();
else if (shotMode) stageShot();
requestAnimationFrame(frame);
