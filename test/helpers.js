// Shared helpers for the Seam 1 tests: drive a Match through its public interface only.
import assert from 'node:assert/strict';
import { stepMatch, readMatch, STEP } from '../game/src/sim/match.js';

export const SETUP = { homeClub: 'harbor', awayClub: 'redcliff', mode: 'single', difficulty: 'normal', matchLengthMinutes: 10, seed: 7 };

/** Step `match` for `seconds` with the same inputs (or inputs(stepIndex) when a function). */
export function run(match, seconds, inputs = []) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepMatch(match, typeof inputs === 'function' ? inputs(i) : inputs);
}

/** Step until `done(state)` holds (at most `seconds`); returns whether it did. */
export function runUntil(match, done, seconds = 10, inputs = []) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (done(readMatch(match))) return true;
    stepMatch(match, typeof inputs === 'function' ? inputs(i) : inputs);
  }
  return done(readMatch(match));
}

/** Steps until the kickoff is taken and the ball is in play. */
export function untilInPlay(match) {
  runUntil(match, (s) => s.phase === 'play', 10);
  assert.equal(readMatch(match).phase, 'play');
}
