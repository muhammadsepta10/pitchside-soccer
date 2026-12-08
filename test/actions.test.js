// Seam 1: what a human does with the Controlled Player: pass, shoot, switch, tackle, press, and
// how Stamina shapes running.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, readMatch, stepMatch, placeBall, placePlayer } from '../game/src/sim/match.js';
import { SETUP, run, runUntil, untilInPlay } from './helpers.js';

/** Ground speed of the ball on the step after the human's next kick. */
function speedAfterKick(match) {
  const b = readMatch(match).ball;
  return Math.hypot(b.vx, b.vy);
}

/** A Match in play where the kickoff taker (Player 1's Controlled Player) has turned to face his own half. */
function facingOwnHalf() {
  const match = createMatch(SETUP);
  untilInPlay(match);
  run(match, 0.25, [{ moveX: -1, moveY: 0 }]);
  return match;
}

test('a pass goes to a teammate in the direction the Controlled Player faces', () => {
  const match = facingOwnHalf();
  const passer = readMatch(match).controlled[0];
  stepMatch(match, [{ pass: true }]);
  const state = readMatch(match);
  assert.equal(state.events.findLast((e) => e.type === 'kick').kind, 'pass');
  assert.equal(state.ball.z, 0, 'along the ground');
  assert.ok(state.ball.vx < 0, 'towards his own half, where he faces');
  assert.notEqual(state.controlled[0], passer, 'control goes to the receiver');
  assert.ok(runUntil(match, (s) => s.ball.ownerId !== null, 4));
  const receiver = readMatch(match).players[readMatch(match).ball.ownerId];
  assert.equal(receiver.side, 0);
  assert.notEqual(receiver.id, passer);
});

test('a charged shot leaves the ground and travels faster than a short pass', () => {
  const passing = facingOwnHalf();
  stepMatch(passing, [{ pass: true }]);
  const passSpeed = speedAfterKick(passing);

  const shooting = createMatch(SETUP);
  untilInPlay(shooting);
  run(shooting, 0.8, [{ moveX: 1, shootHeld: true }]);
  assert.ok(readMatch(shooting).humans[0].charge > 0.6, 'holding the shoot key charges the shot');
  assert.equal(readMatch(shooting).ball.ownerId, readMatch(shooting).controlled[0], 'no shot until the key is let go');
  stepMatch(shooting, [{ moveX: 1 }]);
  const shotSpeed = speedAfterKick(shooting);
  assert.equal(readMatch(shooting).events.findLast((e) => e.type === 'kick').kind, 'shot');
  let highest = 0;
  for (let i = 0; i < 30; i += 1) {
    stepMatch(shooting, []);
    highest = Math.max(highest, readMatch(shooting).ball.z);
  }
  assert.ok(highest > 1, `the shot rose to ${highest.toFixed(2)} m`);
  assert.ok(shotSpeed > passSpeed + 5, `shot ${shotSpeed.toFixed(1)} m/s vs pass ${passSpeed.toFixed(1)} m/s`);
});

test('a harder shot rises higher than a softer one', () => {
  const peak = (seconds) => {
    const match = createMatch(SETUP);
    untilInPlay(match);
    run(match, seconds, [{ moveX: 1, shootHeld: true }]);
    stepMatch(match, [{ moveX: 1 }]);
    let highest = 0;
    for (let i = 0; i < 60; i += 1) { stepMatch(match, []); highest = Math.max(highest, readMatch(match).ball.z); }
    return highest;
  };
  assert.ok(peak(0.9) > peak(0.2) + 0.5);
});

test('a lofted pass flies through the air to a teammate', () => {
  const match = facingOwnHalf();
  stepMatch(match, [{ lob: true }]);
  let highest = 0;
  for (let i = 0; i < 40; i += 1) { stepMatch(match, []); highest = Math.max(highest, readMatch(match).ball.z); }
  assert.ok(highest > 2, `the ball rose to ${highest.toFixed(2)} m`);
  assert.ok(runUntil(match, (s) => s.ball.ownerId !== null, 5));
  assert.equal(readMatch(match).players[readMatch(match).ball.ownerId].side, 0);
});

test('with the mouse, a pass goes towards the cursor', () => {
  const match = createMatch(SETUP);
  untilInPlay(match);
  const me = readMatch(match).players[readMatch(match).controlled[0]];
  stepMatch(match, [{ pass: true, aim: { x: me.x - 5, y: me.y + 20 } }]);
  const ball = readMatch(match).ball;
  assert.ok(ball.vy > Math.abs(ball.vx) * 2, 'towards the cursor, not where he faces');
});

/** A Match in play where the away Team has the ball, carried by its number 9. */
function awayOnTheBall() {
  const match = createMatch(SETUP);
  untilInPlay(match);
  const carrier = readMatch(match).players.find((p) => p.side === 1 && p.number === 9);
  placeBall(match, { x: carrier.x, y: carrier.y });
  runUntil(match, (s) => s.ball.ownerId === carrier.id, 0.5);
  assert.equal(readMatch(match).ball.ownerId, carrier.id);
  return { match, carrier };
}

test('the switch key hands control to another teammate', () => {
  const { match } = awayOnTheBall();
  const before = readMatch(match).controlled[0];
  stepMatch(match, [{ switch: true }]);
  const after = readMatch(match).controlled[0];
  assert.notEqual(after, before);
  assert.equal(readMatch(match).players[after].side, 0);
});

test('when the opponent has the ball, control moves to the teammate nearest it', () => {
  const match = createMatch(SETUP);
  untilInPlay(match);
  const start = readMatch(match).controlled[0];
  const winger = readMatch(match).players.find((p) => p.side === 1 && p.number === 7);
  placeBall(match, { x: winger.x, y: winger.y });
  run(match, 1);
  const state = readMatch(match);
  assert.equal(state.players[state.ball.ownerId]?.side, 1);
  const controlled = state.players[state.controlled[0]];
  assert.notEqual(controlled.id, start);
  const dist = (p) => Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
  const nearest = Math.min(...state.players.filter((p) => p.side === 0 && p.role !== 'GK').map(dist));
  assert.ok(dist(controlled) < nearest + 2.6);
});

test('pressing closes down the carrier and a well-timed tackle wins the ball', () => {
  const gap = (press) => {
    const { match, carrier } = awayOnTheBall();
    const me = () => readMatch(match).players[readMatch(match).controlled[0]];
    const start = Math.hypot(me().x - carrier.x, me().y - carrier.y);
    run(match, 0.4, [{ shootHeld: press }]);
    return { match, carrier, me, closed: start - Math.hypot(me().x - carrier.x, me().y - carrier.y) };
  };
  assert.ok(gap(true).closed > gap(false).closed + 1);

  const { match, carrier, me } = gap(true);
  runUntil(match, (s) => Math.hypot(me().x - carrier.x, me().y - carrier.y) < 1.4 || s.ball.ownerId !== carrier.id, 3, [{ shootHeld: true }]);
  if (readMatch(match).ball.ownerId === carrier.id) stepMatch(match, [{ pass: true }]);
  const state = readMatch(match);
  assert.equal(state.players[state.ball.ownerId].side, 0, 'the human Team won the ball back');
});

test('a tackle right beside the carrier wins the ball', () => {
  const { match, carrier } = awayOnTheBall();
  const id = readMatch(match).controlled[0];
  placePlayer(match, id, { x: carrier.x - 1, y: carrier.y });
  stepMatch(match, [{ pass: true }]);
  assert.equal(readMatch(match).ball.ownerId, id);
});

test('a tackle from too far away misses and leaves the tackler stumbling', () => {
  const { match, carrier } = awayOnTheBall();
  const id = readMatch(match).controlled[0];
  placePlayer(match, id, { x: carrier.x - 6, y: carrier.y + 6 });
  stepMatch(match, [{ pass: true }]);
  assert.equal(readMatch(match).ball.ownerId, carrier.id);
  const tackle = readMatch(match).events.findLast((e) => e.type === 'tackle');
  assert.equal(tackle.won, false);
});

test('sprinting drains Stamina and walking restores it', () => {
  const match = createMatch(SETUP);
  untilInPlay(match);
  const id = readMatch(match).controlled[0];
  run(match, 2, [{ moveX: -1, sprint: true }]);
  const tired = readMatch(match).players[id].stamina;
  assert.ok(tired < 0.9, `Stamina ${tired}`);
  run(match, 2, [{ moveX: -0.3 }]);
  assert.ok(readMatch(match).players[id].stamina > tired);
});

test('a tired player covers less ground than a fresh one', () => {
  const covered = (stamina) => {
    const match = createMatch(SETUP);
    untilInPlay(match);
    const id = readMatch(match).controlled[0];
    placePlayer(match, id, { stamina });
    const startX = readMatch(match).players[id].x;
    run(match, 1, [{ moveX: -1, sprint: true }]);
    return startX - readMatch(match).players[id].x;
  };
  assert.ok(covered(0.1) < covered(1) * 0.85);
});
