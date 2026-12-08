// Seam 1: a Match set up from the menus' choices (Clubs, Mode, Match Length) and what it records
// for the screens (names, statistics, goal events), through the Match simulation's interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, stepMatch, readMatch, STEP } from '../game/src/sim/match.js';

function run(match, seconds, inputs = []) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepMatch(match, inputs);
}

test('a Match uses the chosen Clubs, dresses the away Team in its away kit on a clash, and names every player', () => {
  const match = createMatch({ homeClub: 'sunport', awayClub: 'redcliff', mode: 'single', matchLengthMinutes: 5, seed: 3 });
  const state = readMatch(match);
  assert.deepEqual(state.teams.map((t) => t.club), ['sunport', 'redcliff']);
  assert.deepEqual(state.teams.map((t) => t.kit), ['home', 'away']);
  const sunportNine = state.players.find((p) => p.side === 0 && p.number === 9);
  assert.equal(sunportNine.name, 'Dante Sollero');
  const redcliffKeeper = state.players.find((p) => p.side === 1 && p.number === 1);
  assert.equal(redcliffKeeper.name, 'Gareth Pellow');
});

test('in Local Two Player each human controls a player of his own Team, and Player 2 moves his', () => {
  const match = createMatch({ homeClub: 'harbor', awayClub: 'lakeshore', mode: 'two', matchLengthMinutes: 10, seed: 5 });
  let state = readMatch(match);
  assert.equal(state.controlled.length, 2);
  assert.equal(state.players[state.controlled[0]].side, 0);
  assert.equal(state.players[state.controlled[1]].side, 1);
  for (let i = 0; i < 600 && readMatch(match).phase !== 'play'; i += 1) stepMatch(match, []);
  state = readMatch(match);
  const p2 = state.players[state.controlled[1]];
  const startY = p2.y;
  // Player 2 runs down the screen (towards the near touchline); Player 1 stands still.
  run(match, 1, [{ moveX: 0, moveY: 0 }, { moveX: 0, moveY: 1 }]);
  assert.equal(readMatch(match).players[state.controlled[1]].side, 1);
  assert.ok(p2.y > startY + 3, `Player 2's Controlled Player ran ${p2.y - startY} m`);
});

test('a shot struck straight at goal counts as a shot on target for its Team', () => {
  const match = createMatch({ homeClub: 'harbor', awayClub: 'redcliff', mode: 'single', matchLengthMinutes: 10, seed: 2 });
  for (let i = 0; i < 600 && readMatch(match).phase !== 'play'; i += 1) stepMatch(match, []);
  assert.deepEqual(readMatch(match).stats.shots, [0, 0]);
  // Player 1 takes the kickoff and shoots straight at the goal he attacks.
  stepMatch(match, [{ moveX: 0, moveY: 0, shoot: true }]);
  const { stats } = readMatch(match);
  assert.deepEqual(stats.shots, [1, 0]);
  assert.deepEqual(stats.shotsOnTarget, [1, 0]);
  assert.deepEqual(stats.passes, [0, 0]);
});

test('a whole Match records passes, shots, possession and every goal with its scorer and minute', () => {
  const match = createMatch({ homeClub: 'northvale', awayClub: 'ironbridge', mode: 'watch', matchLengthMinutes: 5, seed: 11 });
  while (readMatch(match).phase !== 'fulltime') stepMatch(match, []);
  const { stats, events, players, score } = readMatch(match);
  assert.ok(stats.passes[0] + stats.passes[1] > 20, `passes ${stats.passes}`);
  assert.ok(stats.shots[0] + stats.shots[1] > 0, `shots ${stats.shots}`);
  for (const side of [0, 1]) assert.ok(stats.shotsOnTarget[side] <= stats.shots[side]);
  assert.equal(stats.possession[0] + stats.possession[1], 100);
  assert.ok(stats.possession.every((p) => p > 0 && p < 100), `possession ${stats.possession}`);
  const goals = events.filter((e) => e.type === 'goal');
  assert.equal(goals.length, score[0] + score[1]);
  for (const goal of goals) {
    assert.ok(players[goal.scorerId].name.length > 0);
    assert.ok(goal.minute >= 0 && goal.minute <= 90);
  }
});
