// Rules: the Clock, half-time and Full Time, goals, the ball going out of play, and which
// Restart follows.
import { PITCH } from './pitch.js';

export const HALF_TIME_MINUTE = 45;
export const FULL_TIME_MINUTE = 90;
/** Real seconds of the half-time break. They are part of the Match Length; the Clock stops. */
export const HALF_TIME_BREAK = 5;

/**
 * Football minutes (0..90, fractional) after `playingSeconds` of real time with the Clock running
 * in a Match of `matchLengthMinutes`: 90 minutes spread over the Match Length less the half-time
 * break, so the whole Match, break included, lasts the Match Length.
 */
export function clockMinute(playingSeconds, matchLengthMinutes) {
  const running = matchLengthMinutes * 60 - HALF_TIME_BREAK;
  return Math.min(FULL_TIME_MINUTE, (playingSeconds * FULL_TIME_MINUTE) / running);
}

/**
 * Which goal the ball is wholly inside, between the posts and under the bar: 'right' (beyond the
 * right goal line), 'left', or null.
 */
export function goalCrossed(ball) {
  const r = PITCH.ballRadius;
  const betweenPosts = Math.abs(ball.y - PITCH.width / 2) < PITCH.goalWidth / 2;
  const underBar = ball.z < PITCH.goalHeight;
  if (!betweenPosts || !underBar) return null;
  if (ball.x > PITCH.length + r) return 'right';
  if (ball.x < -r) return 'left';
  return null;
}

/**
 * Where the ball went when it wholly left the pitch between `prev` {x, y, z} and `ball`:
 *   { type: 'goal', end: 'left'|'right' }          between the posts and under the bar
 *   { type: 'goal-line', end, x, y }               over a goal line anywhere else
 *   { type: 'touchline', x, y }                    over a touchline
 * or null while it is in play. The crossing point is interpolated along the step.
 */
export function ballOut(prev, ball) {
  const r = PITCH.ballRadius;
  const at = (t) => ({ x: prev.x + (ball.x - prev.x) * t, y: prev.y + (ball.y - prev.y) * t, z: prev.z + (ball.z - prev.z) * t });
  for (const [lineX, end] of [[-r, 'left'], [PITCH.length + r, 'right']]) {
    const beyond = end === 'left' ? ball.x < lineX : ball.x > lineX;
    if (!beyond) continue;
    const before = end === 'left' ? prev.x >= lineX : prev.x <= lineX;
    const t = before && ball.x !== prev.x ? (lineX - prev.x) / (ball.x - prev.x) : 1;
    const p = at(t);
    if (p.y >= -r && p.y <= PITCH.width + r) {
      const betweenPosts = Math.abs(p.y - PITCH.width / 2) < PITCH.goalWidth / 2;
      if (betweenPosts && p.z < PITCH.goalHeight) return { type: 'goal', end };
      return { type: 'goal-line', end, x: lineX, y: p.y };
    }
  }
  if (ball.y < -r || ball.y > PITCH.width + r) {
    const lineY = ball.y < -r ? -r : PITCH.width + r;
    const t = ball.y !== prev.y ? (lineY - prev.y) / (ball.y - prev.y) : 1;
    return { type: 'touchline', x: at(Math.max(0, Math.min(1, t))).x, y: lineY };
  }
  return null;
}

/**
 * The Restart after the ball left over a line (`out` from ballOut), given which side touched it
 * last and the Teams ([{ side, attacksRight }]): { kind, side, x, y } where x, y is where it is
 * taken from.
 */
export function restartFor(out, lastTouchSide, teams) {
  const r = PITCH.ballRadius;
  const last = lastTouchSide ?? 0;
  if (out.type === 'touchline') {
    const x = Math.max(1, Math.min(PITCH.length - 1, out.x));
    return { kind: 'throw-in', side: 1 - last, x, y: out.y < PITCH.width / 2 ? -r : PITCH.width + r };
  }
  // Over a goal line: the Team defending that end gets a goal kick if the attackers touched it
  // last, the attackers a corner if the defenders did.
  const defending = teams.find((t) => t.attacksRight === (out.end === 'left')).side;
  const lineX = out.end === 'left' ? 0 : PITCH.length;
  const inward = out.end === 'left' ? 1 : -1;
  if (last === defending) {
    const cornerY = out.y < PITCH.width / 2 ? 0.6 : PITCH.width - 0.6;
    return { kind: 'corner', side: 1 - defending, x: lineX + inward * 0.6, y: cornerY };
  }
  return { kind: 'goal-kick', side: defending, x: lineX + inward * PITCH.goalAreaDepth, y: PITCH.width / 2 + (out.y < PITCH.width / 2 ? -4 : 4) };
}
