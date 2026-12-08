// The Match simulation: the whole state and rules of one Match, with no DOM, canvas, audio or
// wall-clock time. Advance it by a fixed STEP with each human's input frame; read its state.
// Same setup, seed and inputs always give the same Match.
//
//   const match = createMatch({ homeClub, awayClub, mode, difficulty, matchLengthMinutes, seed });
//   stepMatch(match, [player1Frame, player2Frame]);   // frame: { moveX, moveY, sprint, shoot }
//   const state = readMatch(match);                   // read-only view, see MatchState below
import { PITCH } from './pitch.js';
import { createRandom, nextRandom } from './random.js';
import { stepBall, keepInPlay, settleInNet, ballSpeed } from './ball-physics.js';
import { movePlayer } from './player-movement.js';
import { clockMinute, goalCrossed, FULL_TIME_MINUTE } from './rules.js';
import { FORMATION, kickoffSpot, decide } from './team-ai.js';
import { clubById, resolveKits } from '../data/clubs.js';
import { createStats, recordKick, recordPossession } from './statistics.js';

/** Seconds per simulation step. */
export const STEPS_PER_SECOND = 60;
export const STEP = 1 / STEPS_PER_SECOND;

/** Modes: how many humans play and which Team each controls. 'watch' is computer versus computer. */
export const MODES = Object.freeze({ single: [0], two: [0, 1], watch: [] });

const KICKOFF_PAUSE = 1.2;
const GOAL_PAUSE = 3;
const CONTROL_RADIUS = 0.95;
/** Fastest ball (m/s) an outfield player / a Goalkeeper can bring under control. */
const CONTROL_SPEED = 15;
const GK_CONTROL_SPEED = 30;
/** Highest ball (m) an outfield player can control; a Goalkeeper in his area reaches higher and wider. */
const CONTROL_HEIGHT = 1.0;
const GK_REACH = 1.6;
const GK_REACH_FAST = 1.1;
const GK_REACH_HEIGHT = 2.3;
const STEAL_RADIUS = 0.9;
const SHOT_SPEED = 25;
const SHOT_LIFT = 4.6;
const KICK_COOLDOWN = 0.35;
const SWITCH_MARGIN = 2.5;
const SWITCH_COOLDOWN = 0.4;

const DEFAULT_SETUP = Object.freeze({
  homeClub: 'harbor',
  awayClub: 'redcliff',
  mode: 'single',
  difficulty: 'normal',
  matchLengthMinutes: 10,
  seed: 1,
});

/** An empty input frame: no movement, no buttons. */
export const NO_INPUT = Object.freeze({ moveX: 0, moveY: 0, sprint: false, shoot: false });

/**
 * A new Match at its first kickoff.
 * @param {{homeClub?:string, awayClub?:string, mode?:'single'|'two'|'watch', difficulty?:'easy'|'normal'|'hard', matchLengthMinutes?:number, seed?:number}} setup
 */
export function createMatch(setup = {}) {
  const s = { ...DEFAULT_SETUP, ...setup };
  const kits = resolveKits(s.homeClub, s.awayClub);
  const teams = [
    { side: 0, club: s.homeClub, kit: kits[0], attacksRight: true },
    { side: 1, club: s.awayClub, kit: kits[1], attacksRight: false },
  ];
  const players = [];
  for (const team of teams) {
    const roster = clubById(team.club).roster;
    FORMATION.forEach((slot, index) => {
      players.push({
        id: players.length,
        side: team.side,
        slot: index,
        number: slot.number,
        name: roster.find((r) => r.number === slot.number)?.name ?? `Player ${slot.number}`,
        role: slot.role,
        x: 0, y: 0, vx: 0, vy: 0,
        facingX: team.attacksRight ? 1 : -1,
        facingY: 0,
        stamina: 1,
        sprinting: false,
        kickCooldown: 0,
        ownedTime: 0,
      });
    });
  }
  const humans = (MODES[s.mode] ?? MODES.single).map((side) => ({ side, switchCooldown: 0 }));
  const state = {
    setup: s,
    step: 0,
    seconds: 0,
    minute: 0,
    phase: 'kickoff',
    phaseTime: 0,
    kickoffSide: 0,
    score: [0, 0],
    teams,
    players,
    ball: { x: PITCH.length / 2, y: PITCH.width / 2, z: 0, vx: 0, vy: 0, vz: 0, ownerId: null, lastTouchId: null, lastTouchSide: null },
    humans,
    controlled: humans.map(() => null),
    events: [],
    stats: createStats(),
  };
  const match = { state, rng: createRandom(s.seed) };
  lineUpForKickoff(match, 0);
  return match;
}

/**
 * The Match's observable state (read it, do not change it):
 * { setup, step, seconds, minute (0..90), phase ('kickoff'|'play'|'goal'|'fulltime'), kickoffSide,
 *   score [home, away], teams [{side, club, kit ('home'|'away'), attacksRight}], players [{id, side, number, name, role, x, y,
 *   vx, vy, facingX, facingY, stamina, sprinting}], ball {x, y, z, vx, vy, vz, ownerId,
 *   lastTouchSide}, controlled [player id per human], events [{type, step, minute, ...}],
 *   stats {shots, shotsOnTarget, passes, possession (% per Team)} each [home, away] }
 */
export function readMatch(match) {
  return match.state;
}

/** Put the ball at a position with a velocity, loose (for scripted situations and tests). */
export function placeBall(match, { x, y, z = 0, vx = 0, vy = 0, vz = 0 }) {
  const ball = match.state.ball;
  Object.assign(ball, { x, y, z, vx, vy, vz, ownerId: null });
}

/**
 * Advance the Match by one STEP. `inputs[i]` is human i's frame { moveX, moveY (-1..1), sprint,
 * shoot (true on the step the shoot key went down) }; missing frames mean no input.
 */
export function stepMatch(match, inputs = []) {
  const state = match.state;
  if (state.phase === 'fulltime') return;
  state.step += 1;
  state.seconds = state.step / STEPS_PER_SECOND;
  state.phaseTime += STEP;
  state.minute = clockMinute(state.seconds, state.setup.matchLengthMinutes);

  if (state.phase === 'kickoff') {
    if (state.phaseTime >= KICKOFF_PAUSE) startPlay(match);
  } else if (state.phase === 'goal') {
    movePlayers(match, inputs, false);
    stepBall(state.ball, STEP);
    settleInNet(state.ball);
    if (state.phaseTime >= GOAL_PAUSE) lineUpForKickoff(match, state.kickoffSide);
  } else {
    playStep(match, inputs);
  }

  if (state.minute >= FULL_TIME_MINUTE) {
    state.phase = 'fulltime';
    state.phaseTime = 0;
    state.ball.ownerId = null;
    for (const p of state.players) { p.vx = 0; p.vy = 0; p.sprinting = false; }
    emit(state, { type: 'fulltime', score: [...state.score] });
  }
}

function emit(state, event) {
  state.events.push({ ...event, step: state.step, minute: Math.floor(state.minute) });
}

function lineUpForKickoff(match, kickoffSide) {
  const state = match.state;
  state.phase = 'kickoff';
  state.phaseTime = 0;
  state.kickoffSide = kickoffSide;
  for (const p of state.players) {
    const spot = kickoffSpot(p, state.teams[p.side], kickoffSide);
    p.x = spot.x;
    p.y = spot.y;
    p.vx = 0;
    p.vy = 0;
    p.facingX = state.teams[p.side].attacksRight ? 1 : -1;
    p.facingY = 0;
    p.ownedTime = 0;
    p.kickCooldown = 0;
  }
  Object.assign(state.ball, { x: PITCH.length / 2, y: PITCH.width / 2, z: 0, vx: 0, vy: 0, vz: 0, ownerId: null });
  state.humans.forEach((human, i) => {
    state.controlled[i] = kickoffTaker(state, human.side)?.id ?? nearestTo(state, human.side, state.ball).id;
  });
}

function kickoffTaker(state, side) {
  return state.players.find((p) => p.side === side && p.number === 9 && side === state.kickoffSide) ?? null;
}

function startPlay(match) {
  const state = match.state;
  state.phase = 'play';
  state.phaseTime = 0;
  const taker = kickoffTaker(state, state.kickoffSide);
  takePossession(state, taker);
  emit(state, { type: 'kickoff', side: state.kickoffSide });
}

function takePossession(state, player) {
  const ball = state.ball;
  if (ball.ownerId !== player.id) player.ownedTime = 0;
  ball.ownerId = player.id;
  ball.lastTouchId = player.id;
  ball.lastTouchSide = player.side;
}

function kick(state, player, vx, vy, vz, kind) {
  const ball = state.ball;
  ball.ownerId = null;
  ball.vx = vx;
  ball.vy = vy;
  ball.vz = vz;
  ball.lastTouchId = player.id;
  ball.lastTouchSide = player.side;
  player.kickCooldown = KICK_COOLDOWN;
  recordKick(state.stats, state.teams[player.side], ball, kind);
  emit(state, { type: 'kick', playerId: player.id, side: player.side, power: Math.hypot(vx, vy, vz) });
}

function nearestTo(state, side, point, exclude = null) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.side !== side || p === exclude || p.role === 'GK') continue;
    const d = Math.hypot(p.x - point.x, p.y - point.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function owner(state) {
  return state.ball.ownerId === null ? null : state.players[state.ball.ownerId];
}

/** Hand each human the teammate nearest the ball when the Team is not on the ball. */
function updateControlled(state) {
  const ballOwner = owner(state);
  state.humans.forEach((human, i) => {
    human.switchCooldown = Math.max(0, human.switchCooldown - STEP);
    const current = state.players[state.controlled[i]];
    if (ballOwner && ballOwner.side === human.side) {
      if (ballOwner !== current && ballOwner.role !== 'GK') state.controlled[i] = ballOwner.id;
      return;
    }
    if (human.switchCooldown > 0) return;
    const nearest = nearestTo(state, human.side, state.ball);
    const dNearest = Math.hypot(nearest.x - state.ball.x, nearest.y - state.ball.y);
    const dCurrent = Math.hypot(current.x - state.ball.x, current.y - state.ball.y);
    if (nearest !== current && dNearest + SWITCH_MARGIN < dCurrent) {
      state.controlled[i] = nearest.id;
      human.switchCooldown = SWITCH_COOLDOWN;
    }
  });
}

function movePlayers(match, inputs, allowKicks) {
  const state = match.state;
  const ballOwner = owner(state);
  const chasers = [0, 1].map((side) => {
    const humanIndex = state.humans.findIndex((h) => h.side === side);
    if (humanIndex >= 0) return null;
    return nearestTo(state, side, state.ball);
  });
  for (const p of state.players) {
    p.kickCooldown = Math.max(0, p.kickCooldown - STEP);
    const humanIndex = state.controlled.indexOf(p.id);
    let intent;
    if (humanIndex >= 0) {
      const frame = inputs[humanIndex] ?? NO_INPUT;
      let kickVel = null;
      if (frame.shoot && ballOwner === p) {
        kickVel = { vx: p.facingX * SHOT_SPEED, vy: p.facingY * SHOT_SPEED, vz: SHOT_LIFT, kind: 'shot' };
      }
      intent = { dirX: frame.moveX ?? 0, dirY: frame.moveY ?? 0, sprint: !!frame.sprint, kick: kickVel };
    } else {
      intent = decide(p, state.teams[p.side], state.players, state.ball, ballOwner, chasers[p.side], match.rng);
    }
    if (allowKicks && intent.kick && ballOwner === p) kick(state, p, intent.kick.vx, intent.kick.vy, intent.kick.vz, intent.kick.kind);
    movePlayer(p, intent.dirX, intent.dirY, intent.sprint, STEP);
    p.x = Math.max(-1.5, Math.min(PITCH.length + 1.5, p.x));
    p.y = Math.max(-1.5, Math.min(PITCH.width + 1.5, p.y));
    if (state.ball.ownerId === p.id) p.ownedTime += STEP;
  }
}

function resolvePossession(match) {
  const state = match.state;
  const ball = state.ball;
  const current = owner(state);
  if (current) {
    // A close opponent can take the ball off a carrier who has had it a moment.
    if (current.ownedTime > 0.5) {
      for (const p of state.players) {
        if (p.side === current.side || p.kickCooldown > 0) continue;
        if (Math.hypot(p.x - ball.x, p.y - ball.y) < STEAL_RADIUS && nextRandom(match.rng) < 0.05) {
          takePossession(state, p);
          current.kickCooldown = 0.5;
          return;
        }
      }
    }
    return;
  }
  const speed = ballSpeed(ball);
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.kickCooldown > 0) continue;
    const keeper = p.role === 'GK' && inOwnPenaltyArea(state, p);
    if (speed > (keeper ? GK_CONTROL_SPEED : CONTROL_SPEED)) continue;
    if (ball.z > (keeper ? GK_REACH_HEIGHT : CONTROL_HEIGHT)) continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    const reach = keeper ? (speed > 18 ? GK_REACH_FAST : GK_REACH) : CONTROL_RADIUS;
    if (d < reach && d < bestD) { bestD = d; best = p; }
  }
  if (best) takePossession(state, best);
}

function inOwnPenaltyArea(state, player) {
  const fromOwnLine = state.teams[player.side].attacksRight ? player.x : PITCH.length - player.x;
  return fromOwnLine < PITCH.penaltyAreaDepth && Math.abs(player.y - PITCH.width / 2) < PITCH.penaltyAreaWidth / 2;
}

function carryBall(state) {
  const p = owner(state);
  if (!p) return;
  const ball = state.ball;
  ball.x = p.x + p.facingX * 0.6;
  ball.y = p.y + p.facingY * 0.6;
  ball.z = 0;
  ball.vx = p.vx;
  ball.vy = p.vy;
  ball.vz = 0;
}

function playStep(match, inputs) {
  const state = match.state;
  updateControlled(state);
  movePlayers(match, inputs, true);
  if (state.ball.ownerId === null) stepBall(state.ball, STEP);
  else carryBall(state);
  resolvePossession(match);
  if (state.ball.ownerId !== null) carryBall(state);
  recordPossession(state.stats, state.ball, owner(state)?.side);

  const crossed = goalCrossed(state.ball);
  if (crossed) {
    const scoringSide = state.teams.find((t) => t.attacksRight === (crossed === 'right')).side;
    state.score[scoringSide] += 1;
    state.ball.ownerId = null;
    emit(state, { type: 'goal', side: scoringSide, scorerId: state.ball.lastTouchId, score: [...state.score] });
    state.phase = 'goal';
    state.phaseTime = 0;
    state.kickoffSide = 1 - scoringSide;
    return;
  }
  keepInPlay(state.ball);
}
