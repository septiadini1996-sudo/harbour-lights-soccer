// config.js — every locked number and colour of HARBOUR LIGHTS lives
// here: pitch size, player speed, the stamina economy, pass and shot
// speeds, the keeper's reach, the wind bands and the palette. The
// scheme (deep navy base, ivory cream paper, red for the primary
// action, gold for Kestrel and the light) is a deliberate, owner-
// ordered deviation from the team's standing TEAL+CREAM palette for
// this entry only; the INK field names keep their old shape (tealBind
// / tealDeep hold the navy binding and ink) so surfaces change
// together — the values are the scheme.

export const PITCH_W = 105;          // logical pitch length, in units
export const PITCH_H = 68;           // logical pitch width, in units
export const GOAL_Y = 34;            // goal mouth centre on each goal line
export const GOAL_HALF = 7;          // half the goal mouth width
export const CROSSBAR_Z = 3.0;       // a ball higher than this at the line sails over

export const HALF_SECONDS = 45;      // one half: 45 real seconds, shown as 45:00
export const CLOCK_RATE = 60;        // one match minute per real second

export const PLAYER_SPEED = 26;      // base run speed, units per second
export const SPRINT_MULT = 1.45;     // sprint multiplier on the base speed
export const SPEED_FLOOR = 0.62;     // a drained player still moves at 62% + stamina share
export const STAMINA_SPRINT = 14;    // drain per second while sprinting
export const STAMINA_PRESS = 10;     // drain per second while pressing
export const STAMINA_RUN = 2;        // drain per second at a normal run
export const STAMINA_RECOVER = 5;    // recovery per second while walking or still
export const TACKLE_RANGE = 2.2;     // a steal can be tried inside this radius
export const TACKLE_CHANCE = 0.55;   // steal chance per tackle tick
export const TACKLE_TICK = 0.4;      // seconds between steal tries
export const TACKLE_COOLDOWN = 1.0;  // seconds before the same man can lunge again

export const PASS_SPEED = 55;        // a ground pass travels at this speed
export const THROUGH_SPEED = 58;     // a through ball is struck a touch firmer
export const SHOT_MIN = 70;          // shot speed at a tap of the shoot key
export const SHOT_MAX = 95;          // shot speed at full charge
export const SHOT_PEAK_Z = 1.2;      // a driven shot tops out here
export const LOB_SPEED = 55;         // a lob floats at pass speed...
export const LOB_PEAK_Z = 3.4;       // ...but climbs this high, over the keeper
export const BALL_GRAVITY = 22;      // z gravity for the ball's arc
export const BALL_DRAG = 1.35;       // ground friction, exponential per second
export const KEEPER_REACH_Z = 2.2;   // the keeper catches nothing at or above this height
export const KEEPER_REACTION = 0.22; // seconds the keeper waits before she moves
export const KEEPER_DIVE_RANGE = 7;  // how far off her line a dive can reach

export const WIND_SHIFT_SECONDS = 20;  // the harbour wind veers about this often
export const WIND_MAX_VEER = 35;       // degrees it can veer at one shift
export const WIND_AIRBORNE = 1.0;      // wind takes the whole of a flying ball
export const WIND_GROUND = 0.35;       // and a third of a rolling one
export const WIND_BANDS = {
  calm:  { label: 'CALM',  min: 0, max: 4 },
  breezy:{ label: 'BREEZY', min: 5, max: 9 },
  gusty: { label: 'GUSTY', min: 9, max: 14 },
};

export const TACTICS = {
  press: { id: 'press', name: 'PRESS HIGH', blurb: 'Pressing +40% — stamina burns 30% faster',
           pressMult: 1.4, drainMult: 1.3, recoverPlus: 0, pushUp: 0 },
  hold:  { id: 'hold', name: 'HOLD SHAPE', blurb: 'Everyone breathes: +15 stamina, pressing −20%',
           pressMult: 0.8, drainMult: 1.0, recoverPlus: 15, pushUp: 0 },
  allout:{ id: 'allout', name: 'ALL-OUT ATTACK', blurb: 'The midfield joins the attack — counters beware',
           pressMult: 1.0, drainMult: 1.1, recoverPlus: 0, pushUp: 9 },
};

export const INK = {
  nightTop: '#0a1526', nightBottom: '#122540',
  water: '#081120', waterShine: '#46648c',
  pitchA: '#2e7d5b', pitchB: '#256b4d', pitchLine: '#f3e9cf',
  shade: '#060d18', flood: '#ffeec4',
  cream: '#f6f0e2', creamCard: '#ede7d8', tealBind: '#2c4f78', tealDeep: '#152c4e',
  brownInk: '#302719', danger: '#d92b20', gold: '#f2b234',
};

// The eight harbour clubs of the Rooftop Cup (v1.16). Every club fields
// the same canonical shape — a keeper, two defenders, a midfielder, a
// forward, on SHAPE_POINTS below — and makeSquads mirrors it for the away
// side, so a Kestrel–Dockside tie puts every man exactly where the old
// two-club game put him. Keeper shirts are loud and distinct per club.
// `ink` is the shirt-number colour; `letter` rides the club's shield.
// v1.12's note stands: Dockside's outfield kit is brick red and the side
// renamed with it, while Voss's keeper shirt stays purple — she is the
// character the R1 judge already knows, ring, silver streak and all.
export const SHAPE_POINTS = [[6, 34], [26, 17], [26, 51], [46, 34], [63, 34]];
export const TEAMS = [
  {
    id: 'KES', name: 'KESTREL GOLD', letter: 'K',
    shirt: '#f2b234', shorts: '#20242e', trim: '#f6f0e2', keeperShirt: '#e4572e', ink: '#20242e',
    names: ['BRAM HALE', 'OSKAR LIND', 'PIET VANN', 'ELIAS TANNEN', 'KIAN MERCER'],
  },
  {
    id: 'DOC', name: 'DOCKSIDE RED', letter: 'D',
    shirt: '#c23e2a', shorts: '#101820', trim: '#f2b234', keeperShirt: '#6a48a0', ink: '#f6f0e2',
    names: ['MAREN VOSS', 'RUUD BAAS', 'TOMAS IJZER', 'SIL DEKKER', 'NILS MURREN'],
    captainIdx: 0, vossIdx: 0,
  },
  {
    id: 'LAN', name: 'LANTERN ATHLETIC', letter: 'L',
    shirt: '#f1ead6', shorts: '#152c4e', trim: '#f2b234', keeperShirt: '#2e7d5b', ink: '#22303e',
    names: ['ABEL SORN', 'RUDI KANT', 'IVO BRANDT', 'CAS MERTENS', 'LEO VANDER'],
  },
  {
    id: 'MAS', name: 'MASTHEAD ROVERS', letter: 'M',
    shirt: '#274b73', shorts: '#0d1522', trim: '#f6f0e2', keeperShirt: '#8c2f39', ink: '#f6f0e2',
    names: ['HUGO STRAAT', 'PIETER LAAN', 'ANDERS LUND', 'TOMAS BERG', 'SANDER VELD'],
  },
  {
    id: 'BRE', name: 'BREAKWATER CITY', letter: 'B',
    shirt: '#2e8b74', shorts: '#10201c', trim: '#f6f0e2', keeperShirt: '#205a6e', ink: '#f6f0e2',
    names: ['EMRE KAYA', 'LARS BJORN', 'MATEO RUIZ', 'FINN DOYLE', 'YUSUF ADE'],
  },
  {
    id: 'GUL', name: 'GULLWING UNITED', letter: 'G',
    shirt: '#b9c0c7', shorts: '#23272e', trim: '#274b73', keeperShirt: '#4a4f57', ink: '#20242e',
    names: ['OWEN MARSH', 'RORY KEANE', 'STEFAN AHL', 'HUGO PIRES', 'ADAM WREN'],
  },
  {
    id: 'FOG', name: 'FOGHORN ATHLETIC', letter: 'F',
    shirt: '#3c4148', shorts: '#14161a', trim: '#f2b234', keeperShirt: '#6e5636', ink: '#f6f0e2',
    names: ['BORIS LANTZ', 'EMIL SAND', 'KURT HAGEN', 'NILS FALK', 'OTTO RAHN'],
  },
  {
    id: 'PIE', name: 'PIERHEAD UNITED', letter: 'P',
    shirt: '#7fb2d9', shorts: '#1c2f42', trim: '#f6f0e2', keeperShirt: '#31572c', ink: '#16324a',
    names: ['LUCA FERRI', 'MARCO BELL', 'IVAN SOKOL', 'PETR HAVEL', 'DARIO MAREK'],
  },
];

// The golden triangle (v1.16): three passes in a row by three
// DIFFERENT men of one side — no enemy touch, tackle, keeper catch or
// restart between — light it for TRI_LIT_SECONDS and put TRI_STAMINA
// back into the whole side's legs. While it burns, that side's next
// struck shot (never a lob) rides the wind BEND_MULT times harder —
// the harbour bend — and the triangle stays drawn for BEND_AFTERGLOW
// seconds as the shot flies. The wind's own numbers do not move.
export const TRI_PASSES = 3;
export const TRI_LIT_SECONDS = 6;
export const TRI_STAMINA = 12;
export const BEND_MULT = 2.2;
export const BEND_AFTERGLOW = 1.4;

// createRng — a small seeded generator (mulberry32) so staged screenshots and
// the headless selftest are deterministic from their seed.
export function createRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
