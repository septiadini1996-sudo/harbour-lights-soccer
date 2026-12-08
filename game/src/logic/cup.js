// cup.js — the Rooftop Cup (v1.16): eight harbour clubs, three rounds,
// one roof. The bracket is fixed and printed on the cover before a
// ball is kicked; the semi-finals cross the quarters in order. Ties
// the player is not in are played by the match engine itself — never
// by a dice roll behind the curtain — and a drawn tie is replayed,
// the old cup way, until somebody wins it.

import { Match } from './match.js';
import { simulate } from './simulate.js';
import { TEAMS } from '../engine/config.js';

export const ROUND_NAMES = { QF: 'QUARTER-FINAL', SF: 'SEMI-FINAL', F: 'THE FINAL' };
export const QF_PAIRS = [[0, 7], [3, 4], [1, 6], [2, 5]];

export class Cup {
  constructor(seed = 1, playerClub = 0) {
    this.seed = seed;
    this.playerClub = playerClub;
    this.results = { QF: [], SF: [], F: [] };   // {home, away, score:[home,away], winner}
    this.round = 'QF';
    this.champion = null;
    this.playerOut = false;
    this.playerWon = false;
    this.matchNo = 0;
  }

  // pairs — the bracket's ties for a round; the later rounds are dealt
  // by the winners of the round before, in bracket order
  pairs(round) {
    if (round === 'QF') return QF_PAIRS.map(([h, a]) => [h, a]);
    const prev = round === 'SF' ? this.results.QF : this.results.SF;
    if (prev.length < (round === 'SF' ? 4 : 2)) return null;
    const w = prev.map((r) => r.winner);
    return round === 'SF' ? [[w[0], w[1]], [w[2], w[3]]] : [[w[0], w[1]]];
  }

  playerFixture() {
    const ps = this.pairs(this.round);
    if (!ps) return null;
    const f = ps.find(([h, a]) => h === this.playerClub || a === this.playerClub);
    return f ? { round: this.round, home: f[0], away: f[1] } : null;
  }

  // simOne — a tie the player is not in, played whole by the engine:
  // full matches, and a drawn tie replayed on a fresh seed until it is
  // settled (five replays without a winner hands it to the home side —
  // recorded as played, and in practice never reached)
  simOne(home, away) {
    let score = null, winner = null;
    for (let rep = 0; rep < 5; rep++) {
      const m = new Match({
        seed: (this.seed + this.matchNo * 131 + rep * 17) * 13 + 3,
        windBand: 'breezy', humanTeam: -1, audio: null, home, away,
      });
      this.matchNo++;
      simulate(m, 200);
      score = m.score;   // by side: side 0 is the home club
      if (score[0] !== score[1]) { winner = score[0] > score[1] ? home : away; break; }
    }
    if (winner === null) winner = home;
    return { home, away, score, winner };
  }

  simRound(round) {
    for (const [h, a] of this.pairs(round)) {
      if (!this.results[round].some((r) => r.home === h && r.away === a)) {
        this.results[round].push(this.simOne(h, a));
      }
    }
  }

  // recordPlayer — the player's own tie, played by hand, goes into the
  // book (score by side), the rest of the round is played out by the
  // engine, and the bracket moves on. A drawn tie is never recorded:
  // the player replays it, so main calls this only with a winner.
  recordPlayer(scoreBySide) {
    const f = this.playerFixture();
    if (!f) return;
    const winner = scoreBySide[0] > scoreBySide[1] ? f.home : f.away;
    this.results[this.round].push({ home: f.home, away: f.away, score: [...scoreBySide], winner });
    for (const [h, a] of this.pairs(this.round)) {
      if (!(h === f.home && a === f.away)) this.results[this.round].push(this.simOne(h, a));
    }
    if (winner !== this.playerClub) { this.playerOut = true; return; }
    if (this.round === 'F') { this.champion = this.playerClub; this.playerWon = true; return; }
    this.round = this.round === 'QF' ? 'SF' : 'F';
  }

  // simulateAll — the whole bracket played by the engine: the selftest's
  // bracket check and the staging's honest ladder both read it
  simulateAll() {
    for (const r of ['QF', 'SF', 'F']) this.simRound(r);
    const f = this.results.F[0];
    this.champion = f ? f.winner : null;
    return this;
  }
}

// stageCup — hunt the seed whose engine-played bracket brings Kestrel
// Gold and Dockside Red to the same final, so the staged full-time
// frame's cup ladder is a true road to the match it frames. Bounded;
// if the scan comes back empty the caller stages no ladder at all
// rather than printing one the engine never played.
export function stageCup(baseSeed) {
  for (let s = 0; s < 120; s++) {
    const cup = new Cup(baseSeed * 977 + s * 131 + 11, 0);
    cup.simulateAll();
    const f = cup.results.F[0];
    if (f && ((f.home === 0 && f.away === 1) || (f.home === 1 && f.away === 0))) return cup;
  }
  return null;
}

// cupTilesFor — the cup run as three ledger tiles for one club: the
// rounds it has played carry their true scores, the rounds ahead say
// so. Shared by the live full-time screen and the staged one.
export function cupTilesFor(cup, club, finalTile = null) {
  const tile = (round, label) => {
    const r = cup.results[round].find((x) => x.home === club || x.away === club);
    if (r) {
      return {
        top: label,
        sub: `${TEAMS[r.home].id} ${r.score[0]}—${r.score[1]} ${TEAMS[r.away].id}`,
        star: round === 'F' && r.winner === club,
      };
    }
    return { top: label, sub: 'TO COME', star: false };
  };
  return [
    tile('QF', 'QUARTER-FINAL'),
    tile('SF', 'SEMI-FINAL'),
    finalTile ?? tile('F', 'THE FINAL'),
  ];
}
