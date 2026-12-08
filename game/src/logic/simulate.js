// simulate.js — a match fast-forwarded: the fixed-step loop the
// hunts and the selftest both drive.



export function simulate(m, seconds, dt = 1 / 30) {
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
