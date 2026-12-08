// Seam 1: the Match simulation, driven only through its public interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, stepMatch, readMatch, placeBall, STEP } from '../game/src/sim/match.js';
import { PITCH } from '../game/src/sim/pitch.js';

const SETUP = { homeClub: 'harbor', awayClub: 'redcliff', mode: 'single', difficulty: 'normal', matchLengthMinutes: 10, seed: 7 };

function run(match, seconds, inputs = []) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepMatch(match, inputs);
}

/** Steps until the kickoff is taken and the ball is in play. */
function untilInPlay(match) {
  for (let i = 0; i < 600 && readMatch(match).phase !== 'play'; i += 1) stepMatch(match, []);
  assert.equal(readMatch(match).phase, 'play');
}

/** A shot already past the Goalkeeper, inside the far post and under the bar. */
function shootIntoRightGoal(match) {
  placeBall(match, { x: PITCH.length - 0.4, y: PITCH.width / 2 + PITCH.goalWidth / 2 - 0.4, z: 1, vx: 20, vy: 0, vz: 0 });
}

test('a Goalkeeper gathers a ball rolled at the middle of his goal and kicks it clear', () => {
  const match = createMatch(SETUP);
  untilInPlay(match);
  placeBall(match, { x: PITCH.length - 8, y: PITCH.width / 2, z: 0, vx: 12, vy: 0, vz: 0 });
  run(match, 2);
  const state = readMatch(match);
  assert.deepEqual(state.score, [0, 0]);
  const keeper = state.players.find((p) => p.side === 1 && p.role === 'GK');
  assert.ok(state.events.some((e) => e.type === 'kick' && e.playerId === keeper.id));
});

test('a ball wholly over the right goal line between the posts is a goal for the home Team', () => {
  const match = createMatch(SETUP);
  untilInPlay(match);
  shootIntoRightGoal(match);
  run(match, 1);
  const state = readMatch(match);
  assert.deepEqual(state.score, [1, 0]);
  const goal = state.events.find((e) => e.type === 'goal');
  assert.equal(goal.side, 0);
  assert.equal(typeof goal.minute, 'number');
});

test('after a goal the conceding Team kicks off from the centre spot', () => {
  const match = createMatch(SETUP);
  untilInPlay(match);
  shootIntoRightGoal(match);
  run(match, 1);
  for (let i = 0; i < 600 && readMatch(match).phase !== 'kickoff'; i += 1) stepMatch(match, []);
  const state = readMatch(match);
  assert.equal(state.phase, 'kickoff');
  assert.equal(state.kickoffSide, 1);
  assert.equal(state.ball.x, PITCH.length / 2);
  assert.equal(state.ball.y, PITCH.width / 2);
  untilInPlay(match);
  const taker = readMatch(match).players[readMatch(match).ball.ownerId];
  assert.equal(taker.side, 1);
});

for (const matchLengthMinutes of [5, 10, 20]) {
  test(`the Clock runs 0' to 90' over a ${matchLengthMinutes}-minute Match Length, then Full Time`, () => {
    const match = createMatch({ ...SETUP, mode: 'watch', matchLengthMinutes });
    const realSeconds = matchLengthMinutes * 60;
    run(match, realSeconds / 2);
    assert.equal(Math.floor(readMatch(match).minute), 45);
    run(match, realSeconds / 2 - 1);
    assert.notEqual(readMatch(match).phase, 'fulltime');
    assert.ok(readMatch(match).minute < 90);
    run(match, 1.5);
    const state = readMatch(match);
    assert.equal(state.phase, 'fulltime');
    assert.equal(state.minute, 90);
    assert.equal(state.events.at(-1).type, 'fulltime');
  });
}

test('nothing changes after Full Time and the result stays final', () => {
  const match = createMatch({ ...SETUP, matchLengthMinutes: 5 });
  run(match, 5 * 60 + 1, [{ moveX: 1, moveY: 0, sprint: true, shoot: false }]);
  const before = JSON.stringify(readMatch(match));
  run(match, 10, [{ moveX: -1, moveY: 1, sprint: true, shoot: true }]);
  placeBall(match, { x: PITCH.length - 2, y: PITCH.width / 2, z: 1, vx: 20 });
  run(match, 1);
  const after = readMatch(match);
  assert.equal(after.phase, 'fulltime');
  assert.deepEqual(after.score, JSON.parse(before).score);
  const { ball: _b1, ...restBefore } = JSON.parse(before);
  const { ball: _b2, ...restAfter } = JSON.parse(JSON.stringify(after));
  assert.deepEqual(restAfter, restBefore);
});

test('the same setup, seed and inputs give the same Match', () => {
  const script = (i) => ({ moveX: Math.sin(i / 50), moveY: Math.cos(i / 70), sprint: i % 200 < 80, shoot: i % 240 === 0 });
  const play = () => {
    const match = createMatch({ ...SETUP, seed: 42 });
    for (let i = 0; i < 60 * 90; i += 1) stepMatch(match, [script(i)]);
    return JSON.stringify(readMatch(match));
  };
  assert.equal(play(), play());
});

test('different seeds play out differently', () => {
  const play = (seed) => {
    const match = createMatch({ ...SETUP, mode: 'watch', seed });
    run(match, 60);
    return JSON.stringify(readMatch(match).players);
  };
  assert.notEqual(play(1), play(2));
});

test('Player 1 moves the Controlled Player, sprints faster than running, and shoots the ball away', () => {
  const ranFor = (sprint) => {
    const match = createMatch(SETUP);
    untilInPlay(match);
    const id = readMatch(match).controlled[0];
    const startX = readMatch(match).players[id].x;
    run(match, 1, [{ moveX: 1, moveY: 0, sprint, shoot: false }]);
    const state = readMatch(match);
    assert.equal(state.controlled[0], id, 'the kickoff taker stays controlled while he has the ball');
    assert.equal(state.ball.ownerId, id, 'the ball is dribbled at his feet');
    return { match, distance: state.players[id].x - startX };
  };
  const running = ranFor(false);
  const sprinting = ranFor(true);
  assert.ok(running.distance > 3, `ran ${running.distance} m`);
  assert.ok(sprinting.distance > running.distance);

  const { match } = sprinting;
  const ballX = readMatch(match).ball.x;
  stepMatch(match, [{ moveX: 1, moveY: 0, sprint: false, shoot: true }]);
  run(match, 0.5);
  const state = readMatch(match);
  assert.ok(state.ball.x > ballX + 6, 'the shot travels towards the goal');
  assert.ok(state.events.some((e) => e.type === 'kick' && e.side === 0));
});

for (const difficulty of ['easy', 'normal', 'hard']) {
  test(`a computer-versus-computer Match at ${difficulty} runs to Full Time with kicks taken`, () => {
    const match = createMatch({ ...SETUP, mode: 'watch', difficulty, matchLengthMinutes: 5 });
    for (let i = 0; i < 5 * 60 * 60 + 10 && readMatch(match).phase !== 'fulltime'; i += 1) stepMatch(match);
    const state = readMatch(match);
    assert.equal(state.phase, 'fulltime');
    assert.ok(state.events.filter((e) => e.type === 'kick').length > 10);
  });
}

test('a ball that goes wide of the posts is not a goal', () => {
  const match = createMatch(SETUP);
  untilInPlay(match);
  placeBall(match, { x: PITCH.length - 2, y: PITCH.width / 2 + PITCH.goalWidth, z: 0, vx: 20, vy: 0, vz: 0 });
  run(match, 1);
  assert.deepEqual(readMatch(match).score, [0, 0]);
});
