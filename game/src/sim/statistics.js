// Match statistics for the half-time and Full Time screens: shots, shots on target, passes and
// possession per Team, each a [home, away] pair. Kept by the Match simulation as it plays.
import { PITCH } from './pitch.js';

const GRAVITY = 9.81;
/** A kick at the goal mouth (plus this margin each side of the posts) from this close is a shot. */
const SHOT_RANGE = 35;
const SHOT_MOUTH_MARGIN = 4;

/** Fresh statistics: { shots, shotsOnTarget, passes, possession (% per Team), possessionSteps }. */
export function createStats() {
  return { shots: [0, 0], shotsOnTarget: [0, 0], passes: [0, 0], possession: [50, 50], possessionSteps: [0, 0] };
}

/**
 * Where a kick from the ball's position with its current velocity reaches the goal line `lineX`:
 * { y, z } (z below 0 means it has bounced first), or null if it is not heading there.
 */
function atGoalLine(ball, lineX) {
  if (Math.abs(ball.vx) < 0.01) return null;
  const t = (lineX - ball.x) / ball.vx;
  if (t <= 0) return null;
  return { y: ball.y + ball.vy * t, z: ball.z + ball.vz * t - (GRAVITY * t * t) / 2 };
}

/** Kick kinds (as the Match simulation names them) that count as passes; a throw-in does not. */
const PASS_KINDS = new Set(['pass', 'lob', 'clear']);

/**
 * Count the kick a player of `team` just made with the ball now moving. `kind` ('shot', 'pass',
 * 'lob', 'clear', 'throw') says what the kicker meant when known; without it a kick aimed at the
 * goal mouth from within shooting range is a shot and any other kick a pass. A shot is on target
 * when its line crosses the goal line between the posts and under the bar.
 */
export function recordKick(stats, team, ball, kind) {
  const side = team.side;
  const lineX = team.attacksRight ? PITCH.length : 0;
  const reach = atGoalLine(ball, lineX);
  const mouth = reach ? Math.abs(reach.y - PITCH.width / 2) : Infinity;
  const isShot = kind ? kind === 'shot' : Math.abs(lineX - ball.x) < SHOT_RANGE && mouth < PITCH.goalWidth / 2 + SHOT_MOUTH_MARGIN;
  if (!isShot) {
    if (!kind || PASS_KINDS.has(kind)) stats.passes[side] += 1;
    return;
  }
  stats.shots[side] += 1;
  if (reach && mouth < PITCH.goalWidth / 2 && reach.z < PITCH.goalHeight) stats.shotsOnTarget[side] += 1;
}

/** Count one step of play for the Team on the ball (or, with the ball loose, the last to touch it). */
export function recordPossession(stats, ball, ownerSide) {
  const side = ownerSide ?? ball.lastTouchSide;
  if (side !== 0 && side !== 1) return;
  stats.possessionSteps[side] += 1;
  const total = stats.possessionSteps[0] + stats.possessionSteps[1];
  const home = Math.round((stats.possessionSteps[0] / total) * 100);
  stats.possession[0] = home;
  stats.possession[1] = 100 - home;
}
