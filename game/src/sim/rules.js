// Rules: the Clock, goals and Full Time.
import { PITCH } from './pitch.js';

export const FULL_TIME_MINUTE = 90;

/** Football minutes (0..90, fractional) after `seconds` of real time in a Match of `matchLengthMinutes`. */
export function clockMinute(seconds, matchLengthMinutes) {
  return Math.min(FULL_TIME_MINUTE, (seconds * FULL_TIME_MINUTE) / (matchLengthMinutes * 60));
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
