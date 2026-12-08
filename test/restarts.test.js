// Seam 1: the ball going out of play, Restarts, and half-time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, readMatch, placeBall, STEP } from '../game/src/sim/match.js';
import { PITCH } from '../game/src/sim/pitch.js';
import { SETUP, run, runUntil, untilInPlay } from './helpers.js';

test('a ball over the bar is not a goal; the defending Team takes a goal kick', () => {
  const match = createMatch(SETUP);
  untilInPlay(match);
  placeBall(match, { x: PITCH.length - 3, y: PITCH.width / 2, z: 3.2, vx: 22, vy: 0, vz: 1, lastTouchSide: 0 });
  runUntil(match, (s) => s.phase === 'restart', 1);
  const state = readMatch(match);
  assert.deepEqual(state.score, [0, 0]);
  assert.equal(state.phase, 'restart');
  assert.equal(state.restart.kind, 'goal-kick');
  assert.equal(state.restart.side, 1);
});

for (const lastTouchSide of [0, 1]) {
  test(`over a touchline after Team ${lastTouchSide} touched it, the other Team throws in where it went out`, () => {
    const match = createMatch(SETUP);
    untilInPlay(match);
    placeBall(match, { x: 30, y: 2, vx: 0, vy: -12, lastTouchSide });
    runUntil(match, (s) => s.phase === 'restart', 1);
    const state = readMatch(match);
    assert.equal(state.phase, 'restart');
    assert.equal(state.restart.kind, 'throw-in');
    assert.equal(state.restart.side, 1 - lastTouchSide);
    assert.ok(Math.abs(state.restart.x - 30) < 2);
    assert.ok(state.ball.y <= 0.2);
  });
}

test('wide of the posts off a defender is a corner; off an attacker a goal kick', () => {
  const wide = (lastTouchSide) => {
    const match = createMatch(SETUP);
    untilInPlay(match);
    // Home attacks the right goal in the first half, so away defends it.
    placeBall(match, { x: PITCH.length - 2, y: PITCH.width / 2 - 9, vx: 18, vy: 0, lastTouchSide });
    runUntil(match, (s) => s.phase === 'restart', 1);
    const state = readMatch(match);
    assert.deepEqual(state.score, [0, 0]);
    return state.restart;
  };
  const offDefender = wide(1);
  assert.equal(offDefender.kind, 'corner');
  assert.equal(offDefender.side, 0);
  assert.ok(offDefender.x > PITCH.length - 2 && offDefender.y < 2, 'taken from the near corner');
  const offAttacker = wide(0);
  assert.equal(offAttacker.kind, 'goal-kick');
  assert.equal(offAttacker.side, 1);
});

test("the human's Controlled Player takes his Team's Restart, aims it and plays it", () => {
  const match = createMatch(SETUP);
  untilInPlay(match);
  placeBall(match, { x: 60, y: PITCH.width - 2, vx: 0, vy: 12, lastTouchSide: 1 });
  runUntil(match, (s) => s.phase === 'restart', 1);
  let state = readMatch(match);
  assert.equal(state.restart.side, 0);
  const takerId = state.controlled[0];
  assert.equal(state.restart.takerId, takerId);
  assert.equal(state.ball.ownerId, takerId);
  run(match, 3);
  assert.equal(readMatch(match).phase, 'restart', 'the human decides when to take it');
  run(match, 0.2, [{ moveX: 0.6, moveY: -0.8 }]);
  run(match, STEP, [{ pass: true }]);
  state = readMatch(match);
  assert.equal(state.phase, 'play');
  const kick = state.events.findLast((e) => e.type === 'kick');
  assert.equal(kick.playerId, takerId);
  assert.ok(state.ball.vy < 0, 'thrown into the pitch');
});

test('the computer takes its own Restart after a short pause', () => {
  const match = createMatch(SETUP);
  untilInPlay(match);
  placeBall(match, { x: 60, y: 2, vx: 0, vy: -12, lastTouchSide: 0 });
  runUntil(match, (s) => s.phase === 'restart', 1);
  assert.ok(runUntil(match, (s) => s.phase === 'play', 3));
  const kick = readMatch(match).events.findLast((e) => e.type === 'kick');
  assert.equal(kick.side, 1);
});

test("at 45' half-time comes, the Teams switch ends, and the second half starts with a kickoff", () => {
  const match = createMatch({ ...SETUP, mode: 'watch', matchLengthMinutes: 5 });
  assert.ok(runUntil(match, (s) => s.phase === 'halftime', 5 * 60));
  let state = readMatch(match);
  assert.equal(state.minute, 45);
  assert.ok(state.events.some((e) => e.type === 'halftime'));
  run(match, 2);
  assert.equal(readMatch(match).minute, 45, 'the Clock stops during the break');
  assert.ok(runUntil(match, (s) => s.phase === 'kickoff', 10));
  state = readMatch(match);
  assert.equal(state.half, 2);
  assert.equal(state.teams[0].attacksRight, false);
  assert.equal(state.teams[1].attacksRight, true);
  assert.equal(state.kickoffSide, 1);
  untilInPlay(match);
  state = readMatch(match);
  assert.equal(state.players[state.ball.ownerId].side, 1);
  assert.ok(state.minute >= 45 && state.minute < 46);
});

test('after half-time a goal in the left goal counts for the home Team', () => {
  const match = createMatch({ ...SETUP, matchLengthMinutes: 5 });
  runUntil(match, (s) => s.half === 2 && s.phase === 'play', 5 * 60);
  const before = [...readMatch(match).score];
  placeBall(match, { x: 0.4, y: PITCH.width / 2, z: 1, vx: -20, lastTouchSide: 0 });
  run(match, 0.5);
  assert.deepEqual(readMatch(match).score, [before[0] + 1, before[1]]);
});
