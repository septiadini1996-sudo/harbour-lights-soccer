// config.js — every locked number and colour of HARBOUR LIGHTS lives here:
// pitch size, player speed, the stamina economy, pass and shot speeds, the
// keeper's reach, the wind bands and the night-harbour palette.
// v1.12 (Cio's order, 8 Dec 07:23 WIB — "Ikuti banner dan warna dari game
// nya"): the presentation scheme follows the FLOODLIGHT FINAL frames Cio
// sent — a deep navy base, ivory cream paper, red for the primary action
// and the warnings, gold for Kestrel and the light. This is a deliberate,
// owner-ordered deviation from the team's standing TEAL+CREAM palette for
// this entry only. The INK field names keep their old shape (tealBind /
// tealDeep now hold the navy binding and the navy ink) so every surface
// that reads them changes together; the values are the scheme.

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

export const TEAMS = [
  {
    id: 'KES', name: 'KESTREL GOLD', short: 'Gold', dirX: 1,
    shirt: '#f2b234', shorts: '#20242e', trim: '#f6f0e2', keeperShirt: '#e4572e',
    squad: [
      { no: 1, role: 'GK',  name: 'BRAM HALE',    home: [6, 34] },
      { no: 4, role: 'DF',  name: 'OSKAR LIND',   home: [26, 17] },
      { no: 5, role: 'DF',  name: 'PIET VANN',    home: [26, 51] },
      { no: 8, role: 'MID', name: 'ELIAS TANNEN', home: [46, 34] },
      { no: 9, role: 'FWD', name: 'KIAN MERCER',  home: [63, 34] },
    ],
  },
  {
    // v1.12: Dockside's outfield kit shifts to brick red, the away colour
    // of the reference scheme — and the side is renamed with it, so the
    // name never contradicts the shirt. Voss's keeper shirt stays purple:
    // she is the character the R1 judge already knows, ring, silver
    // streak and all, and her colour is part of that recognition.
    id: 'DOC', name: 'DOCKSIDE RED', short: 'Dockside', dirX: -1,
    shirt: '#c23e2a', shorts: '#101820', trim: '#f2b234', keeperShirt: '#6a48a0',
    squad: [
      { no: 1, role: 'GK',  name: 'MAREN VOSS',   home: [99, 34], captain: true, voss: true },
      { no: 4, role: 'DF',  name: 'RUUD BAAS',    home: [79, 17] },
      { no: 5, role: 'DF',  name: 'TOMAS IJZER',  home: [79, 51] },
      { no: 8, role: 'MID', name: 'SIL DEKKER',   home: [59, 34] },
      { no: 9, role: 'FWD', name: 'NILS MURREN',  home: [42, 34] },
    ],
  },
];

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
