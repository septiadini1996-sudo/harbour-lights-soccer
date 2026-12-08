// tableau.js — the two sides lined up across the centre circle for
// the menu, keepers and all, the ball on the spot between them.

import { Match } from './match.js';

export function makeTableau(baseSeed, windBand) {
  const m = new Match({ seed: baseSeed, windBand, humanTeam: 0, audio: null });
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
