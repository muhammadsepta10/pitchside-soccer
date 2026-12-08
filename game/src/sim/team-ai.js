// Team AI (a simple first version): every player the computer moves holds a 4-4-2 shape that
// slides with the ball, the nearest outfield player chases a ball his Team does not have, a ball
// carrier dribbles at goal, passes under pressure and shoots in range, and the Goalkeeper guards
// his line and clears the ball upfield.
import { PITCH } from './pitch.js';
import { nextRandom, randomBetween } from './random.js';
import { loftedKick } from './ball-physics.js';

/**
 * The 4-4-2 shape for a Team attacking towards +x, in metres from its own goal line:
 * number, role, x, y.
 */
export const FORMATION = Object.freeze([
  { number: 1, role: 'GK', x: 2, y: 34 },
  { number: 2, role: 'DF', x: 18, y: 58 },
  { number: 5, role: 'DF', x: 15, y: 42 },
  { number: 4, role: 'DF', x: 15, y: 26 },
  { number: 3, role: 'DF', x: 18, y: 10 },
  { number: 7, role: 'MF', x: 33, y: 57 },
  { number: 8, role: 'MF', x: 31, y: 41 },
  { number: 6, role: 'MF', x: 31, y: 27 },
  { number: 11, role: 'MF', x: 33, y: 11 },
  { number: 9, role: 'FW', x: 46, y: 39 },
  { number: 10, role: 'FW', x: 47, y: 29 },
]);

const SHOOTING_RANGE = 18;
const PRESSURE_DISTANCE = 2.4;
/** Share of running speed a Goalkeeper moves across his line to meet a shot. */
const KEEPER_SHOT_SPEED_SHARE = 0.75;

function toWorld(team, x, y) {
  return team.attacksRight ? { x, y } : { x: PITCH.length - x, y: PITCH.width - y };
}

/** Where `player` lines up for a kickoff taken by `kickoffSide`. */
export function kickoffSpot(player, team, kickoffSide) {
  const slot = FORMATION[player.slot];
  let { x, y } = slot;
  if (slot.role === 'FW') {
    if (team.side === kickoffSide) {
      x = slot.number === 9 ? PITCH.length / 2 - 0.4 : PITCH.length / 2 - 3;
      y = slot.number === 9 ? PITCH.width / 2 : PITCH.width / 2 - 6;
    } else {
      x = PITCH.length / 2 - PITCH.centreCircleRadius - 1.5;
    }
  }
  return toWorld(team, x, y);
}

/** Where `player` wants to stand in the Team's shape, given the ball and who has it. */
export function shapeSpot(player, team, ball, inPossession) {
  const slot = FORMATION[player.slot];
  if (slot.role === 'GK') {
    const lineX = team.attacksRight ? 1.4 : PITCH.length - 1.4;
    const y = PITCH.width / 2 + Math.max(-3, Math.min(3, (ball.y - PITCH.width / 2) * 0.4));
    return { x: lineX, y };
  }
  const ballAlong = team.attacksRight ? ball.x : PITCH.length - ball.x;
  const shift = (ballAlong - PITCH.length / 2) * 0.55 + (inPossession ? 9 : -3);
  const x = Math.max(6, Math.min(PITCH.length - 8, slot.x + shift));
  const spot = toWorld(team, x, slot.y);
  spot.y = Math.max(2, Math.min(PITCH.width - 2, spot.y + (ball.y - PITCH.width / 2) * 0.3));
  return spot;
}

function towards(player, x, y, arriveRadius = 3) {
  const dx = x - player.x;
  const dy = y - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.25) return { dirX: 0, dirY: 0 };
  const k = Math.min(1, d / arriveRadius) / d;
  return { dirX: dx * k, dirY: dy * k };
}

function kickTowards(fromX, fromY, toX, toY, speed, lift) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const d = Math.hypot(dx, dy) || 1;
  return { vx: (dx / d) * speed, vy: (dy / d) * speed, vz: lift };
}

function nearestOpponentDistance(player, players) {
  let best = Infinity;
  for (const other of players) {
    if (other.side === player.side) continue;
    best = Math.min(best, Math.hypot(other.x - player.x, other.y - player.y));
  }
  return best;
}

function choosePassTarget(player, team, players) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of players) {
    if (mate.side !== player.side || mate === player || mate.role === 'GK') continue;
    const d = Math.hypot(mate.x - player.x, mate.y - player.y);
    if (d < 7 || d > 32) continue;
    const progress = (mate.x - player.x) * (team.attacksRight ? 1 : -1);
    const space = Math.min(8, nearestOpponentDistance(mate, players));
    const score = progress * 0.6 + space * 1.5 - d * 0.15;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

/** What the ball carrier does: { dirX, dirY, sprint, kick } with kick null or a velocity. */
function carry(player, team, players, ball, rng) {
  const goalX = team.attacksRight ? PITCH.length : 0;
  const goalY = PITCH.width / 2;
  if (player.role === 'GK') {
    if (player.ownedTime < 0.7) return { dirX: 0, dirY: 0, sprint: false, kick: null };
    const target = choosePassTarget(player, team, players) ?? { x: PITCH.length / 2, y: goalY };
    const d = Math.hypot(target.x - player.x, target.y - player.y);
    return { dirX: 0, dirY: 0, sprint: false, kick: kickTowards(player.x, player.y, target.x, target.y, Math.min(26, 9 + d * 0.45), 4 + d * 0.12) };
  }
  const toGoal = Math.hypot(goalX - player.x, goalY - player.y);
  if (toGoal < SHOOTING_RANGE && player.ownedTime > 0.25) {
    // Aim inside the post farther from the Goalkeeper's side of the goal.
    const farSide = player.y < goalY ? 1 : -1;
    const aimY = goalY + farSide * (PITCH.goalWidth / 2 - randomBetween(rng, 0.3, 2.2));
    return { dirX: 0, dirY: 0, sprint: false, kick: kickTowards(player.x, player.y, goalX, aimY, randomBetween(rng, 21, 27), randomBetween(rng, 1.5, 5.5)) };
  }
  const pressed = nearestOpponentDistance(player, players) < PRESSURE_DISTANCE;
  if (pressed && player.ownedTime > 0.35 && nextRandom(rng) < 0.12) {
    const mate = choosePassTarget(player, team, players);
    if (mate) {
      const lead = 0.5;
      const tx = mate.x + mate.vx * lead;
      const ty = mate.y + mate.vy * lead;
      const d = Math.hypot(tx - player.x, ty - player.y);
      return { dirX: 0, dirY: 0, sprint: false, kick: kickTowards(player.x, player.y, tx, ty, Math.min(22, 7 + d * 0.75), 0) };
    }
  }
  const aimY = goalY + (player.y - goalY) * 0.55;
  const move = towards(player, goalX, aimY, 1);
  return { ...move, sprint: player.stamina > 0.45 && !pressed, kick: null };
}

/**
 * The computer's decision for `player` this step: { dirX, dirY, sprint, kick }.
 * `chaser` is the player of this Team who goes for a ball the Team does not have.
 */
export function decide(player, team, players, ball, owner, chaser, rng) {
  if (owner === player) return carry(player, team, players, ball, rng);
  const inPossession = owner !== null && owner.side === player.side;
  if (player.role === 'GK') {
    const ownGoalX = team.attacksRight ? 0 : PITCH.length;
    const ballNear = Math.hypot(ball.x - ownGoalX, ball.y - PITCH.width / 2) < 15;
    const lineX = team.attacksRight ? 1.4 : PITCH.length - 1.4;
    const incoming = owner === null && (lineX - ball.x) * ball.vx > 0 && Math.abs(ball.vx) > 8;
    if (incoming) {
      // A shot: get across to where it will cross his line.
      const t = (lineX - ball.x) / ball.vx;
      const y = Math.max(PITCH.width / 2 - 4, Math.min(PITCH.width / 2 + 4, ball.y + ball.vy * t));
      const move = towards(player, lineX, y, 0.3);
      return { dirX: move.dirX * KEEPER_SHOT_SPEED_SHARE, dirY: move.dirY * KEEPER_SHOT_SPEED_SHARE, sprint: false, kick: null };
    }
    if (owner === null && ballNear) return { ...towards(player, ball.x, ball.y, 1), sprint: true, kick: null };
    const spot = shapeSpot(player, team, ball, inPossession);
    return { ...towards(player, spot.x, spot.y, 1.5), sprint: false, kick: null };
  }
  if (player === chaser && !inPossession) {
    const tx = ball.x + ball.vx * 0.25;
    const ty = ball.y + ball.vy * 0.25;
    const d = Math.hypot(tx - player.x, ty - player.y);
    return { ...towards(player, tx, ty, 0.5), sprint: d > 5 && player.stamina > 0.25, kick: null };
  }
  const spot = shapeSpot(player, team, ball, inPossession);
  return { ...towards(player, spot.x, spot.y, 4), sprint: false, kick: null };
}

/**
 * How the computer takes a Restart of `kind` ('throw-in' | 'corner' | 'goal-kick') with `taker`:
 * the ball's velocity { vx, vy, vz }.
 */
export function restartKick(taker, team, players, kind, rng) {
  const goalX = team.attacksRight ? PITCH.length : 0;
  if (kind === 'corner') {
    // Swing it into the box around the penalty spot.
    const tx = goalX + (team.attacksRight ? -1 : 1) * randomBetween(rng, 7, 13);
    const ty = PITCH.width / 2 + randomBetween(rng, -6, 6);
    return loftedKick(taker.x, taker.y, tx, ty);
  }
  let best = null;
  let bestScore = -Infinity;
  for (const mate of players) {
    if (mate.side !== taker.side || mate === taker || mate.role === 'GK') continue;
    const d = Math.hypot(mate.x - taker.x, mate.y - taker.y);
    const progress = (mate.x - taker.x) * (team.attacksRight ? 1 : -1);
    const space = Math.min(8, nearestOpponentDistance(mate, players));
    const score = kind === 'throw-in'
      ? space * 1.2 - Math.abs(d - 12) * 0.5 + progress * 0.2
      : space * 1.5 - Math.abs(d - 40) * 0.3 + progress * 0.1;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  const target = best ?? { x: PITCH.length / 2, y: PITCH.width / 2 };
  if (kind === 'throw-in') return throwTo(taker.x, taker.y, target.x, target.y);
  return loftedKick(taker.x, taker.y, target.x, target.y);
}

/** A throw-in from (fromX, fromY) to (toX, toY): a gentle lob no faster than a throw. */
export function throwTo(fromX, fromY, toX, toY) {
  const kick = loftedKick(fromX, fromY, toX, toY);
  const speed = Math.hypot(kick.vx, kick.vy);
  const k = speed > 15 ? 15 / speed : 1;
  return { vx: kick.vx * k, vy: kick.vy * k, vz: Math.min(kick.vz, 5) };
}
