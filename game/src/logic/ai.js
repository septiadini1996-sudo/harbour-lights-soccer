// ai.js — the football brain both teams share: build-up triangles when they
// hold the ball, a presser and a lane-cover when they do not, and a keeper who
// reads the ball a fifth of a second late — Maren Voss waits, then explodes.

import {
  GOAL_Y, PITCH_W, PITCH_H, PASS_SPEED, THROUGH_SPEED, SHOT_PEAK_Z, LOB_PEAK_Z,
  LOB_SPEED, KEEPER_REACTION, KEEPER_REACH_Z, TACKLE_RANGE, BEND_AFTERGLOW, clamp, dist,
} from '../engine/config.js';

function goalXOf(team) { return team === 0 ? PITCH_W : 0; }        // the goal a team attacks
function ownGoalXOf(team) { return team === 0 ? 0 : PITCH_W; }     // the goal it defends
function dirOf(team) { return team === 0 ? 1 : -1; }

// nearestOf — the closest players of a squad to a point, keepers excluded on request
export function nearestOf(squad, x, y, skipKeeper) {
  let best = null, bestD = Infinity;
  for (const p of squad) {
    if (skipKeeper && p.isKeeper) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function opponentsNear(match, p, radius) {
  const foe = match.squads[1 - p.team];
  let n = 0;
  for (const o of foe) if (!o.isKeeper && dist(o.x, o.y, p.x, p.y) < radius) n++;
  return n;
}

// passTargetScore — how good a pass to this teammate looks right now
function passTargetScore(match, from, mate) {
  const dir = dirOf(from.team);
  const advance = (mate.x - from.x) * dir;                       // ground gained
  const space = 14 - Math.min(14, opponentsNear(match, mate, 9) * 6);
  const d = dist(from.x, from.y, mate.x, mate.y);
  return advance * 2.2 + space - d * 0.22 + (mate.role === 'FWD' ? 9 : 0);
}

// choosePass — the best team-mate for a pass, and whether it should be a through ball
export function choosePass(match, carrier) {
  const squad = match.squads[carrier.team];
  let best = null, bestScore = -Infinity, through = false;
  for (const mate of squad) {
    if (mate === carrier || mate.isKeeper) continue;
    const s = passTargetScore(match, carrier, mate);
    if (s > bestScore) { bestScore = s; best = mate; through = false; }
    // a runner beyond the last defender earns the through ball instead
    const dir = dirOf(carrier.team);
    const foes = match.squads[1 - carrier.team].filter((o) => !o.isKeeper);
    const lastLine = Math.max(...foes.map((o) => o.x * dir));
    if (mate.x * dir > lastLine - 4 && (mate.role === 'FWD' || mate.role === 'MID')) {
      const s2 = s + 10;
      if (s2 > bestScore) { bestScore = s2; best = mate; through = true; }
    }
  }
  return { mate: best, through };
}

// strikePass — a pass that travels: led into the receiver's run, never teleported
export function strikePass(match, carrier, mate, through) {
  const ball = match.ball;
  const lead = through ? 0.55 : 0.34;
  const tx = mate.x + mate.vx * lead + (through ? dirOf(carrier.team) * 6 : 0);
  const ty = mate.y + mate.vy * lead;
  const d = dist(ball.x, ball.y, tx, ty);
  ball.intended = mate;
  ball.strike(tx, ty, through ? THROUGH_SPEED : PASS_SPEED, through ? 0.5 : 0, through ? 'through' : 'pass', carrier);
  match.stats[carrier.team].passTry++;
  match.stats[carrier.team].passDist += d;
  match.audio?.kick(0.4);
}

// strikeShot — aim at the far corner from the keeper, with the keeper's habits priced in
export function strikeShot(match, shooter, power, lob) {
  const ball = match.ball;
  const gx = goalXOf(shooter.team);
  const keeper = match.squads[1 - shooter.team][0];
  const farSide = keeper.y <= GOAL_Y ? GOAL_Y + 5.2 : GOAL_Y - 5.2;
  const aimY = farSide + (match.rng() - 0.5) * 3.2;
  const speed = lob ? LOB_SPEED : 70 + (95 - 70) * clamp(power, 0, 1);
  // the harbour bend: while his side's golden triangle burns, a struck
  // shot — never a lob, the lob is already the high answer — rides the
  // wind harder (ball.js applies the multiplier), and the triangle is
  // spent in the striking: its points stay on the pitch for the
  // afterglow, so the frame can show what bent the ball
  const tri = match.tri ? match.tri[shooter.team] : null;
  const bend = !lob && !!tri && tri.lit > 0;
  ball.intended = null;
  ball.strike(gx, aimY, speed, lob ? LOB_PEAK_Z : SHOT_PEAK_Z, lob ? 'lob' : bend ? 'bend' : 'shot', shooter);
  if (bend) {
    tri.lit = 0;
    tri.afterglow = BEND_AFTERGLOW;
    match.bendShots = (match.bendShots ?? 0) + 1;
  }
  match.stats[shooter.team].shots++;
  match.audio?.kick(lob ? 0.5 : 0.9);
}

// carrierThink — the man on the ball decides: shoot, pass, or carry it himself
function carrierThink(match, p, dt) {
  p.thinkT = (p.thinkT ?? 0) - dt;
  // keep dribbling toward the dribble target between decisions
  if (p.dribbleX !== undefined) {
    const dGoal = dist(p.x, p.y, goalXOf(p.team), GOAL_Y);
    const spaceAhead = opponentsNear(match, { x: p.x + dirOf(p.team) * 9, y: p.y, team: p.team }, 7) === 0;
    p.state = (spaceAhead && p.stamina > 35 && dGoal > 16) ? 'sprint' : 'run';
    p.moveToward(p.dribbleX, p.dribbleY, dt, 0.99);
  }
  if (p.thinkT > 0) return;
  p.thinkT = 0.3;
  const gx = goalXOf(p.team);
  const dGoal = Math.hypot(gx - p.x, GOAL_Y - p.y);
  const pressed = opponentsNear(match, p, 5.5) > 0;
  const keeper = match.squads[1 - p.team][0];
  const keeperOffLine = Math.abs(keeper.x - ownGoalXOf(1 - p.team)) > 4.2;

  if ((dGoal < 30 && opponentsNear(match, p, 1.6) === 0) || dGoal < 22) {
    // a real look at goal: lob her if she has wandered, otherwise drive it far-corner
    strikeShot(match, p, 0.55 + match.rng() * 0.4, keeperOffLine && match.rng() < 0.5);
    return;
  }
  if (p.role === 'FWD' && dGoal < 38 && match.rng() < 0.3) {
    strikeShot(match, p, 0.4 + match.rng() * 0.35, keeperOffLine);
    return;
  }
  const { mate, through } = choosePass(match, p);
  const mateScore = mate ? passTargetScore(match, p, mate) : -Infinity;
  if (mate && (pressed || mateScore > 14 || match.rng() < 0.12)) {
    strikePass(match, p, mate, through);
    return;
  }
  // carry it: at the goal, veering away from the nearest marker
  const foe = nearestOf(match.squads[1 - p.team], p.x, p.y, true);
  let veer = 0;
  if (foe) veer = p.y <= foe.y ? -7 : 7;
  p.dribbleX = p.x + dirOf(p.team) * 16;
  p.dribbleY = clamp(p.y + veer, 4, PITCH_H - 4);
}

// supportSpot — where an off-ball man belongs: his station, shifted with the ball
function supportSpot(match, p, plain = false) {
  const ball = match.ball;
  const tac = match.tactic[p.team];
  const push = tac ? tac.pushUp * dirOf(p.team) : 0;
  let sx = p.homeX + (ball.x - PITCH_W / 2) * 0.30 + (p.role === 'GK' ? 0 : push);
  let sy = p.homeY + (ball.y - GOAL_Y) * 0.20;
  const weHave = ball.owner && ball.owner.team === p.team;
  if (!plain && weHave && ball.owner !== p) {
    // build the triangle: one man wide, one beyond the ball line
    if (p.role === 'MID') { sx = ball.x - dirOf(p.team) * 6; sy = ball.y > GOAL_Y ? 12 : PITCH_H - 12; }
    if (p.role === 'FWD') { sx = ball.x + dirOf(p.team) * 19; sy = clamp(ball.y + (ball.y > GOAL_Y ? -12 : 12), 6, PITCH_H - 6); }
  }
  return [clamp(sx, 2, PITCH_W - 2), clamp(sy, 3, PITCH_H - 3)];
}

// runKeeper — the keeper reads the ball KEEPER_REACTION seconds late, holds her
// arc, and explodes only once a shot is truly struck: she never moves first.
function runKeeper(match, keeper, dt) {
  const ball = match.ball;
  keeper.sense = keeper.sense || [];
  keeper.sense.push({ t: match.time, x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, z: ball.z, owner: ball.owner });
  while (keeper.sense.length > 2 && keeper.sense[1].t <= match.time - KEEPER_REACTION) keeper.sense.shift();
  const seen = keeper.sense[0];

  if (ball.owner === keeper) {
    keeper.state = 'hold';
    keeper.holdBallT -= dt;
    if (keeper.holdBallT <= 0) {
      // distribute: the free midfielder or the far winger of her own side
      const mates = match.squads[keeper.team].filter((m) => !m.isKeeper);
      const pick = mates.reduce((a, b) => (opponentsNear(match, a, 8) <= opponentsNear(match, b, 8) ? a : b));
      ball.intended = pick;
      ball.strike(pick.x + pick.vx * 0.4, pick.y + pick.vy * 0.4, 62, 1.6, 'punt', keeper);
      match.stats[keeper.team].passTry++;
      match.stats[keeper.team].passDist += dist(ball.x, ball.y, pick.x, pick.y);
      match.audio?.kick(0.5);
    }
    return;
  }

  if (keeper.diveT > 0) {
    keeper.diveT -= dt;
    keeper.moveToward(keeper.x, keeper.diveToY, dt, 1.15);
    keeper.state = 'dive';
    return;
  }

  const gx = ownGoalXOf(keeper.team);
  const dir = dirOf(keeper.team);
  // she sweeps: the farther the ball, the farther she strays off her line —
  // and a keeper caught out there is a keeper who can be lobbed
  const arcX = gx + dir * (3.4 + clamp(dist(seen.x, seen.y, gx, GOAL_Y) / PITCH_W, 0, 1) * 6);
  const targetY = clamp(GOAL_Y + (seen.y - GOAL_Y) * 0.74, GOAL_Y - 8.5, GOAL_Y + 8.5);
  keeper.state = 'run';
  keeper.moveToward(arcX, targetY, dt, 1);

  // the explosion: a struck ball on its way in, close enough to reach by
  // diving — judged on what she saw 0.22 s ago, never on the ball itself:
  // she never moves first, so a close, early finish can still beat her
  const seenVx = seen.vx ?? 0, seenVy = seen.vy ?? 0;
  const comingIn = seen.owner === null && Math.sign(seenVx) === -dir && Math.hypot(seenVx, seenVy) > 18;
  if (comingIn) {
    const tCross = (arcX - seen.x) / (seenVx || -dir);
    if (tCross > 0 && tCross < 0.55) {
      const crossY = seen.y + seenVy * tCross;
      if (Math.abs(crossY - keeper.y) < 6 && (seen.z ?? 0) < 3.4) {
        keeper.diveT = 0.38;
        keeper.diveToY = clamp(crossY, GOAL_Y - 9, GOAL_Y + 9);
        keeper.state = 'dive';
      }
    }
  }
}

// runAIPlayer — one AI-controlled outfielder for one tick
function runAIPlayer(match, p, dt) {
  const ball = match.ball;
  if (p.isKeeper) { runKeeper(match, p, dt); return; }

  if (ball.owner === p) { carrierThink(match, p, dt); return; }

  // a pass is coming to me: run to meet it, do not admire it
  if (ball.owner === null && ball.intended === p) {
    const tMeet = clamp(dist(p.x, p.y, ball.x, ball.y) / 55, 0.1, 0.8);
    p.state = 'run';
    p.moveToward(ball.x + ball.vx * tMeet * 0.6, ball.y + ball.vy * tMeet * 0.6, dt, 1);
    return;
  }

  // a keeper holds the ball: nobody hunts what is already in her
  // hands — not the men who would press a carrier into the ground,
  // not her own men drifting in after it. Both sides fall back to
  // their plain stations until she throws (the crowd Cio watched
  // gather on a held ball, 8 Dec)
  if (ball.owner && ball.owner.isKeeper) {
    const [sx, sy] = supportSpot(match, p, true);
    p.state = dist(p.x, p.y, sx, sy) > 4 ? 'run' : 'idle';
    p.moveToward(sx, sy, dt, 0.8);
    return;
  }

  const ourBall = ball.owner && ball.owner.team === p.team;
  const loose = ball.owner === null && ball.intended === null;

  if (ourBall) {
    const [sx, sy] = supportSpot(match, p);
    p.state = dist(p.x, p.y, sx, sy) > 3 ? 'run' : 'idle';
    p.moveToward(sx, sy, dt, 0.8);
    return;
  }

  if (loose) {
    const chaser = nearestOf(match.squads[p.team], ball.x, ball.y, true);
    if (chaser === p) { p.state = 'run'; p.moveToward(ball.x, ball.y, dt, 1); return; }
    const [sx, sy] = supportSpot(match, p);
    p.state = 'idle'; p.moveToward(sx, sy, dt, 0.7);
    return;
  }

  // a pass is in flight to someone else: hold the shape and watch it land
  if (!ball.owner) {
    const [sx, sy] = supportSpot(match, p);
    p.state = dist(p.x, p.y, sx, sy) > 4 ? 'run' : 'idle';
    p.moveToward(sx, sy, dt, 0.8);
    return;
  }

  // their ball: one man presses, the next shuts the cheapest lane, the rest hold shape
  const carrier = ball.owner;
  const mySquad = match.squads[p.team].filter((m) => !m.isKeeper);
  const byDist = [...mySquad].sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
  const tac = match.tactic[p.team];
  if (byDist[0] === p) {
    p.state = 'press';
    const pressBoost = tac ? tac.pressMult : 1;
    p.moveToward(carrier.x, carrier.y, dt, clamp(pressBoost * 0.97, 0.78, 1.2));
    return;
  }
  if (byDist[1] === p) {
    // stand in the lane to their most advanced team-mate
    const theirBest = match.squads[carrier.team].filter((m) => m !== carrier && !m.isKeeper)
      .sort((a, b) => (b.x * dirOf(carrier.team)) - (a.x * dirOf(carrier.team)))[0];
    if (theirBest) {
      p.state = 'run';
      p.moveToward((carrier.x + theirBest.x) / 2, (carrier.y + theirBest.y) / 2, dt, 0.9);
      return;
    }
  }
  const [sx, sy] = supportSpot(match, p);
  p.state = dist(p.x, p.y, sx, sy) > 4 ? 'run' : 'idle';
  p.moveToward(sx, sy, dt, 0.75);
}

// runAI — advance every AI-driven player: the whole Dockside team, plus the
// human's team-mates and both keepers when a person is playing
export function runAI(match, dt) {
  for (let t = 0; t < 2; t++) {
    for (const p of match.squads[t]) {
      if (match.humanTeam === t && p === match.activePlayer && !p.isKeeper) continue;
      if (match.humanTeam === t && match.ball.owner === p && !p.isKeeper) continue;
      runAIPlayer(match, p, dt);
    }
  }
}
