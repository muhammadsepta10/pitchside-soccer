// Ball physics: rolling with friction on the grass, flight under gravity, and bounces.
import { PITCH } from './pitch.js';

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

/**
 * Keep a ball that went over a touchline or wide of the goal inside the pitch by bouncing it back
 * (a stand-in until Restarts exist). Returns true when it bounced.
 */
export function keepInPlay(ball) {
  const r = PITCH.ballRadius;
  let bounced = false;
  const inMouth = Math.abs(ball.y - PITCH.width / 2) < PITCH.goalWidth / 2 && ball.z < PITCH.goalHeight;
  if (ball.y < r) { ball.y = r; ball.vy = Math.abs(ball.vy) * 0.4; bounced = true; }
  if (ball.y > PITCH.width - r) { ball.y = PITCH.width - r; ball.vy = -Math.abs(ball.vy) * 0.4; bounced = true; }
  if (!inMouth && ball.x < r) { ball.x = r; ball.vx = Math.abs(ball.vx) * 0.4; bounced = true; }
  if (!inMouth && ball.x > PITCH.length - r) { ball.x = PITCH.length - r; ball.vx = -Math.abs(ball.vx) * 0.4; bounced = true; }
  return bounced;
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
