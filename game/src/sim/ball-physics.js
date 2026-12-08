// Ball physics: rolling with friction on the grass, flight under gravity, and bounces.
import { PITCH, GOAL_POSTS_Y } from './pitch.js';

const GRAVITY = 9.81;
/** Proportional drag on the ground (1/s) and a constant rolling resistance (m/s²). */
const ROLL_DRAG = 0.55;
const ROLL_RESISTANCE = 1.4;
const AIR_DRAG = 0.08;
const BOUNCE = 0.5;
const SKID = 0.85;

/** Advance a loose `ball` by `dt` seconds. */
export function stepBall(ball, dt) {
  const airborne = ball.z > 0 || ball.vz > 0;
  if (airborne) {
    ball.vz -= GRAVITY * dt;
    const drag = 1 - AIR_DRAG * dt;
    ball.vx *= drag;
    ball.vy *= drag;
  } else {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 0) {
      const slowed = Math.max(0, speed * (1 - ROLL_DRAG * dt) - ROLL_RESISTANCE * dt);
      ball.vx *= slowed / speed;
      ball.vy *= slowed / speed;
    }
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    if (ball.vz < -1.5) {
      ball.vz = -ball.vz * BOUNCE;
      ball.vx *= SKID;
      ball.vy *= SKID;
    } else {
      ball.vz = 0;
    }
  }
}

/** The ball's ground speed in m/s. */
export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

const POST_RADIUS = 0.06;

/**
 * Bounce a loose ball that met a post or the crossbar while moving from `prev` {x, y, z} to its
 * current position. Returns true when it hit the goal frame.
 */
export function hitGoalFrame(prev, ball) {
  const r = PITCH.ballRadius;
  for (const lineX of [0, PITCH.length]) {
    const outward = lineX === 0 ? -1 : 1;
    if ((prev.x - lineX) * outward > 0 || (ball.x - lineX) * outward < 0) continue;
    const t = ball.x === prev.x ? 1 : (lineX - prev.x) / (ball.x - prev.x);
    const y = prev.y + (ball.y - prev.y) * t;
    const z = prev.z + (ball.z - prev.z) * t;
    const postY = Math.abs(y - GOAL_POSTS_Y[0]) < Math.abs(y - GOAL_POSTS_Y[1]) ? GOAL_POSTS_Y[0] : GOAL_POSTS_Y[1];
    const near = Math.abs(y - postY);
    const betweenPosts = y > GOAL_POSTS_Y[0] && y < GOAL_POSTS_Y[1];
    const onPost = near < r + POST_RADIUS && z < PITCH.goalHeight + r;
    const onBar = betweenPosts && Math.abs(z - PITCH.goalHeight) < r + POST_RADIUS;
    if (!onPost && !onBar) continue;
    ball.x = lineX - outward * (r + POST_RADIUS + 0.01);
    ball.vx = -ball.vx * 0.55;
    if (onPost) ball.vy += (y < postY ? -1 : 1) * Math.abs(ball.vx) * 0.3;
    if (onBar) ball.vz = (z > PITCH.goalHeight ? 1 : -1) * Math.abs(ball.vz) * 0.5;
    return true;
  }
  return false;
}

/**
 * The speed to roll a ground pass so it covers `distance` metres and still arrives at
 * `arriveSpeed` m/s, given the grass's drag (capped at `maxSpeed`).
 */
export function groundPassSpeed(distance, arriveSpeed = 5, maxSpeed = 26) {
  const k = ROLL_DRAG;
  const c = ROLL_RESISTANCE;
  const travelled = (v0) => (v0 - arriveSpeed) / k - (c / (k * k)) * Math.log((k * v0 + c) / (k * arriveSpeed + c));
  let lo = arriveSpeed;
  let hi = maxSpeed;
  if (travelled(hi) <= distance) return hi;
  for (let i = 0; i < 30; i += 1) {
    const mid = (lo + hi) / 2;
    if (travelled(mid) < distance) lo = mid;
    else hi = mid;
  }
  return hi;
}

/**
 * A lofted kick from (fromX, fromY) that lands about at (toX, toY): { vx, vy, vz }. Longer
 * kicks fly higher.
 */
export function loftedKick(fromX, fromY, toX, toY) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const d = Math.hypot(dx, dy) || 1;
  const vz = Math.max(4.5, Math.min(13, 3 + d * 0.2));
  const flight = (2 * vz) / GRAVITY;
  const speed = Math.min(30, d / (flight * (1 - AIR_DRAG * flight * 0.5)));
  return { vx: (dx / d) * speed, vy: (dy / d) * speed, vz };
}

/** Hold a ball that is in the net inside the goal frame, losing its pace. */
export function settleInNet(ball) {
  const minX = -PITCH.goalDepth + 0.2;
  const maxX = PITCH.length + PITCH.goalDepth - 0.2;
  if (ball.x < minX) { ball.x = minX; ball.vx = Math.abs(ball.vx) * 0.15; }
  if (ball.x > maxX) { ball.x = maxX; ball.vx = -Math.abs(ball.vx) * 0.15; }
  const half = PITCH.goalWidth / 2 - 0.2;
  const cy = PITCH.width / 2;
  if (ball.y < cy - half) { ball.y = cy - half; ball.vy = Math.abs(ball.vy) * 0.15; }
  if (ball.y > cy + half) { ball.y = cy + half; ball.vy = -Math.abs(ball.vy) * 0.15; }
  if (ball.z > PITCH.goalHeight - 0.2) { ball.z = PITCH.goalHeight - 0.2; ball.vz = -Math.abs(ball.vz) * 0.2; }
}
