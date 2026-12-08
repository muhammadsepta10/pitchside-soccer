// The Match simulation: the whole state and rules of one Match, with no DOM, canvas, audio or
// wall-clock time. Advance it by a fixed STEP with each human's input frame; read its state.
// Same setup, seed and inputs always give the same Match.
//
//   const match = createMatch({ homeClub, awayClub, mode, difficulty, matchLengthMinutes, seed });
//   stepMatch(match, [player1Frame, player2Frame]);   // frames: see InputFrame below
//   const state = readMatch(match);                   // read-only view, see MatchState below
import { PITCH } from './pitch.js';
import { createRandom, nextRandom } from './random.js';
import { stepBall, settleInNet, ballSpeed, hitGoalFrame, groundPassSpeed, loftedKick } from './ball-physics.js';
import { movePlayer } from './player-movement.js';
import { clockMinute, ballOut, restartFor, HALF_TIME_MINUTE, HALF_TIME_BREAK, FULL_TIME_MINUTE } from './rules.js';
import { FORMATION, kickoffSpot, decide, restartKick, throwTo } from './team-ai.js';
import { clubById, resolveKits } from '../data/clubs.js';
import { createStats, recordKick, recordPossession } from './statistics.js';

/** Seconds per simulation step. */
export const STEPS_PER_SECOND = 60;
export const STEP = 1 / STEPS_PER_SECOND;

/** Modes: how many humans play and which Team each controls. 'watch' is computer versus computer. */
export const MODES = Object.freeze({ single: [0], two: [0, 1], watch: [] });

const KICKOFF_PAUSE = 1.2;
const GOAL_PAUSE = 3;
/** The computer takes its Restarts after this pause; a human's is taken for him after the longer one. */
const RESTART_PAUSE = 1.2;
const HUMAN_RESTART_TIMEOUT = 6;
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
/** A human pressing the ball carrier gets closer and wins it more often. */
const PRESS_STEAL_RADIUS = 1.25;
const PRESS_STEAL_CHANCE = 0.08;
/** A tackle (the pass key off the ball) wins it from a carrier this close; a miss costs a stumble. */
const TACKLE_REACH = 1.7;
const TACKLE_STUMBLE = 0.6;
/** A charged shot: seconds to full power, speed and lift from no charge to full charge. */
const CHARGE_TIME = 1;
const SHOT_SPEED_MIN = 16;
const SHOT_SPEED_MAX = 31;
const SHOT_LIFT_MIN = 0.8;
const SHOT_LIFT_MAX = 7.5;
/** A shoot press with no hold (`shoot: true`) shoots at this charge. */
const QUICK_SHOT_CHARGE = 0.7;
const KICK_COOLDOWN = 0.35;
const SWITCH_MARGIN = 2.5;
const SWITCH_COOLDOWN = 0.4;
/** After a manual switch or a pass, automatic switching waits this long. */
const MANUAL_SWITCH_HOLD = 1.2;

const DEFAULT_SETUP = Object.freeze({
  homeClub: 'harbor',
  awayClub: 'redcliff',
  mode: 'single',
  difficulty: 'normal',
  matchLengthMinutes: 10,
  seed: 1,
});

/**
 * A human's input for one step (every field optional):
 *   moveX, moveY  -1..1 run direction        sprint     held
 *   pass          pressed this step: short ground pass with the ball, tackle without it
 *   shootHeld     held: charges a shot with the ball (release shoots), presses the carrier without it
 *   shoot         pressed this step: an instant shot at medium power
 *   lob           pressed this step: lofted / through pass
 *   switch        pressed this step: switch Controlled Player
 *   aim           {x, y} pitch point (mouse): pass / shoot towards it instead of the facing
 */
export const NO_INPUT = Object.freeze({ moveX: 0, moveY: 0, sprint: false, shoot: false, pass: false, shootHeld: false, lob: false, switch: false, aim: null });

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
        pressing: false,
        stumble: 0,
        kickCooldown: 0,
        ownedTime: 0,
      });
    });
  }
  const humans = (MODES[s.mode] ?? MODES.single).map((side) => ({ side, switchCooldown: 0, manualHold: 0, charge: 0, receiverId: null }));
  const state = {
    setup: s,
    step: 0,
    seconds: 0,
    playingSeconds: 0,
    minute: 0,
    half: 1,
    phase: 'kickoff',
    phaseTime: 0,
    kickoffSide: 0,
    restart: null,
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
 * { setup, step, seconds, minute (0..90, stops during the half-time break), half (1|2),
 *   phase ('kickoff'|'play'|'restart'|'goal'|'halftime'|'fulltime'), kickoffSide,
 *   restart (during 'restart': { kind: 'throw-in'|'corner'|'goal-kick', side, x, y, takerId }, else null),
 *   score [home, away], teams [{side, club, kit ('home'|'away'), attacksRight}], players [{id, side, number, name, role, x, y,
 *   vx, vy, facingX, facingY, stamina (0..1), sprinting, pressing}], ball {x, y, z, vx, vy, vz,
 *   ownerId, lastTouchSide}, controlled [player id per human], humans [{side, charge (0..1 shot
 *   power being charged)}], events [{type, step, minute, ...}],
 *   stats {shots, shotsOnTarget, passes, possession (% per Team)} each [home, away] }
 * Events: kickoff, kick {playerId, side, kind: pass|lob|shot|throw|clear, power}, tackle {won},
 * goal {side, scorerId}, restart {kind, side}, halftime, fulltime.
 */
export function readMatch(match) {
  return match.state;
}

/**
 * Put the ball at a position with a velocity, loose (for scripted situations and tests);
 * `lastTouchSide` says which Team touched it last.
 */
export function placeBall(match, { x, y, z = 0, vx = 0, vy = 0, vz = 0, lastTouchSide }) {
  const ball = match.state.ball;
  Object.assign(ball, { x, y, z, vx, vy, vz, ownerId: null });
  if (lastTouchSide !== undefined) Object.assign(ball, { lastTouchSide, lastTouchId: null });
}

/** Put player `id` somewhere, standing, optionally with a given Stamina (for scripted situations and tests). */
export function placePlayer(match, id, { x, y, stamina }) {
  const p = match.state.players[id];
  Object.assign(p, { x: x ?? p.x, y: y ?? p.y, vx: 0, vy: 0 });
  if (stamina !== undefined) p.stamina = stamina;
}

/** Advance the Match by one STEP. `inputs[i]` is human i's InputFrame; missing frames mean no input. */
export function stepMatch(match, inputs = []) {
  const state = match.state;
  if (state.phase === 'fulltime') return;
  state.step += 1;
  state.seconds = state.step / STEPS_PER_SECOND;
  state.phaseTime += STEP;

  if (state.phase === 'halftime') {
    if (state.phaseTime >= HALF_TIME_BREAK) startSecondHalf(match);
    return;
  }
  state.playingSeconds += STEP;
  state.minute = clockMinute(state.playingSeconds, state.setup.matchLengthMinutes);

  if (state.phase === 'kickoff') {
    if (state.phaseTime >= KICKOFF_PAUSE) startPlay(match);
  } else if (state.phase === 'goal') {
    movePlayers(match, inputs, 'still');
    stepBall(state.ball, STEP);
    settleInNet(state.ball);
    if (state.phaseTime >= GOAL_PAUSE) lineUpForKickoff(match, state.kickoffSide);
  } else if (state.phase === 'restart') {
    restartStep(match, inputs);
  } else {
    playStep(match, inputs);
  }

  if (state.half === 1 && state.minute >= HALF_TIME_MINUTE) {
    state.minute = HALF_TIME_MINUTE;
    stopPlay(state, 'halftime');
    emit(state, { type: 'halftime', score: [...state.score] });
  } else if (state.minute >= FULL_TIME_MINUTE) {
    stopPlay(state, 'fulltime');
    emit(state, { type: 'fulltime', score: [...state.score] });
  }
}

function stopPlay(state, phase) {
  state.phase = phase;
  state.phaseTime = 0;
  state.restart = null;
  state.ball.ownerId = null;
  for (const p of state.players) { p.vx = 0; p.vy = 0; p.sprinting = false; p.pressing = false; }
  for (const h of state.humans) h.charge = 0;
}

function startSecondHalf(match) {
  const state = match.state;
  state.half = 2;
  for (const team of state.teams) team.attacksRight = !team.attacksRight;
  lineUpForKickoff(match, 1);
}

function emit(state, event) {
  state.events.push({ ...event, step: state.step, minute: Math.floor(state.minute) });
}

function lineUpForKickoff(match, kickoffSide) {
  const state = match.state;
  state.phase = 'kickoff';
  state.phaseTime = 0;
  state.kickoffSide = kickoffSide;
  state.restart = null;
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
    p.stumble = 0;
  }
  Object.assign(state.ball, { x: PITCH.length / 2, y: PITCH.width / 2, z: 0, vx: 0, vy: 0, vz: 0, ownerId: null });
  state.humans.forEach((human, i) => {
    state.controlled[i] = kickoffTaker(state, human.side)?.id ?? nearestTo(state, human.side, state.ball).id;
    human.charge = 0;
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
  for (const human of state.humans) human.receiverId = null;
  if (ball.ownerId !== player.id) player.ownedTime = 0;
  ball.ownerId = player.id;
  ball.lastTouchId = player.id;
  ball.lastTouchSide = player.side;
}

function kick(state, player, vel, kind) {
  const ball = state.ball;
  ball.ownerId = null;
  ball.vx = vel.vx;
  ball.vy = vel.vy;
  ball.vz = vel.vz;
  ball.lastTouchId = player.id;
  ball.lastTouchSide = player.side;
  player.kickCooldown = KICK_COOLDOWN;
  recordKick(state.stats, state.teams[player.side], ball, kind);
  emit(state, { type: 'kick', playerId: player.id, side: player.side, kind, power: Math.hypot(vel.vx, vel.vy, vel.vz) });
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

function humanIndexFor(state, side) {
  return state.humans.findIndex((h) => h.side === side);
}

/** Hand each human the right player: the carrier when his Team has the ball, a switch on request, or the teammate nearest the ball. */
function updateControlled(state, inputs) {
  const ballOwner = owner(state);
  const ball = state.ball;
  state.humans.forEach((human, i) => {
    human.switchCooldown = Math.max(0, human.switchCooldown - STEP);
    human.manualHold = Math.max(0, human.manualHold - STEP);
    const current = state.players[state.controlled[i]];
    if (ballOwner && ballOwner.side === human.side) {
      if (ballOwner !== current && ballOwner.role !== 'GK') state.controlled[i] = ballOwner.id;
      return;
    }
    if (inputs[i]?.switch) {
      // The teammate best placed to reach the ball: nearest to where it will be in a moment.
      const ahead = { x: ball.x + ball.vx * 0.4, y: ball.y + ball.vy * 0.4 };
      const next = nearestTo(state, human.side, ahead, current);
      if (next) state.controlled[i] = next.id;
      human.manualHold = MANUAL_SWITCH_HOLD;
      return;
    }
    if (human.switchCooldown > 0 || human.manualHold > 0) return;
    const nearest = nearestTo(state, human.side, ball);
    const dNearest = Math.hypot(nearest.x - ball.x, nearest.y - ball.y);
    const dCurrent = Math.hypot(current.x - ball.x, current.y - ball.y);
    if (nearest !== current && dNearest + SWITCH_MARGIN < dCurrent) {
      state.controlled[i] = nearest.id;
      human.switchCooldown = SWITCH_COOLDOWN;
    }
  });
}

/** Unit direction a human plays the ball in: towards the aim point, or where the player faces. */
function playDirection(p, frame) {
  if (frame.aim) {
    const dx = frame.aim.x - p.x;
    const dy = frame.aim.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.5) return { x: dx / d, y: dy / d, aim: frame.aim };
  }
  return { x: p.facingX, y: p.facingY, aim: null };
}

/**
 * The teammate a pass in direction `dir` should find: the best placed within the arc in front,
 * near the ideal distance for that pass; with an aim point, the teammate nearest it.
 */
function passReceiver(state, p, dir, lofted) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of state.players) {
    if (mate.side !== p.side || mate === p || mate.role === 'GK') continue;
    const dx = mate.x - p.x;
    const dy = mate.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 3 || d > (lofted ? 65 : 45)) continue;
    let score;
    if (dir.aim) {
      const off = Math.hypot(mate.x - dir.aim.x, mate.y - dir.aim.y);
      if (off > 7) continue;
      score = -off;
    } else {
      const cos = (dx * dir.x + dy * dir.y) / d;
      if (cos < (lofted ? 0.6 : 0.5)) continue;
      score = cos * 12 - Math.abs(d - (lofted ? 28 : 15)) * 0.2;
    }
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

/** A human's pass or lofted pass from `p`; hands control to the receiver. Returns the velocity. */
function humanPass(state, humanIndex, p, frame, lofted) {
  const dir = playDirection(p, frame);
  const mate = passReceiver(state, p, dir, lofted);
  let tx;
  let ty;
  if (mate) {
    const d = Math.hypot(mate.x - p.x, mate.y - p.y);
    const lead = lofted ? d / 16 : d / 14;
    tx = mate.x + mate.vx * lead;
    ty = mate.y + mate.vy * lead;
    if (lofted) {
      // A through ball: drop it into the space ahead of the receiver.
      const forward = state.teams[p.side].attacksRight ? 1 : -1;
      if ((mate.x - p.x) * forward > 5) tx += forward * 4;
    }
    handTo(state, humanIndex, mate);
  } else if (dir.aim) {
    tx = dir.aim.x;
    ty = dir.aim.y;
  } else {
    tx = p.x + dir.x * (lofted ? 25 : 12);
    ty = p.y + dir.y * (lofted ? 25 : 12);
  }
  if (lofted) return loftedKick(p.x, p.y, tx, ty);
  const d = Math.hypot(tx - p.x, ty - p.y) || 1;
  const speed = groundPassSpeed(d, 5);
  return { vx: ((tx - p.x) / d) * speed, vy: ((ty - p.y) / d) * speed, vz: 0 };
}

/** Give the human control of the receiver of his pass; with no movement input he goes to meet it. */
function handTo(state, humanIndex, mate) {
  state.controlled[humanIndex] = mate.id;
  state.humans[humanIndex].manualHold = MANUAL_SWITCH_HOLD;
  state.humans[humanIndex].receiverId = mate.id;
}

/** A human's throw-in: to the teammate in the throwing direction, or into space that way. */
function humanThrow(state, humanIndex, p, frame, long) {
  const dir = playDirection(p, frame);
  const mate = passReceiver(state, p, dir, false);
  let tx = p.x + dir.x * (long ? 22 : 12);
  let ty = p.y + dir.y * (long ? 22 : 12);
  if (mate) {
    tx = mate.x;
    ty = mate.y;
    handTo(state, humanIndex, mate);
  }
  return throwTo(p.x, p.y, tx, ty);
}

function shotVelocity(p, frame, charge) {
  const dir = playDirection(p, frame);
  const speed = SHOT_SPEED_MIN + (SHOT_SPEED_MAX - SHOT_SPEED_MIN) * charge;
  const lift = SHOT_LIFT_MIN + (SHOT_LIFT_MAX - SHOT_LIFT_MIN) * charge ** 1.6;
  return { vx: dir.x * speed, vy: dir.y * speed, vz: lift };
}

/** What a human's Controlled Player `p` does this step: { dirX, dirY, sprint, kick: {vel, kind} | null }. */
function humanIntent(state, humanIndex, p, frame, ballOwner) {
  const human = state.humans[humanIndex];
  const intent = { dirX: frame.moveX ?? 0, dirY: frame.moveY ?? 0, sprint: !!frame.sprint, kick: null };
  if (ballOwner === p) {
    if (frame.pass) intent.kick = { vel: humanPass(state, humanIndex, p, frame, false), kind: 'pass' };
    else if (frame.lob) intent.kick = { vel: humanPass(state, humanIndex, p, frame, true), kind: 'lob' };
    else if (frame.shoot) intent.kick = { vel: shotVelocity(p, frame, QUICK_SHOT_CHARGE), kind: 'shot' };
    else if (frame.shootHeld) human.charge = Math.min(1, human.charge + STEP / CHARGE_TIME);
    else if (human.charge > 0) intent.kick = { vel: shotVelocity(p, frame, human.charge), kind: 'shot' };
    if (intent.kick) human.charge = 0;
    return intent;
  }
  human.charge = 0;
  const idle = Math.hypot(intent.dirX, intent.dirY) < 0.1;
  if (ballOwner === null && human.receiverId === p.id && idle && state.phase === 'play') {
    // Meet the pass: step towards where the ball is going.
    const tx = state.ball.x + state.ball.vx * 0.35 - p.x;
    const ty = state.ball.y + state.ball.vy * 0.35 - p.y;
    const d = Math.hypot(tx, ty);
    if (d > 0.3) { intent.dirX = tx / d; intent.dirY = ty / d; }
  }
  const opponentHasBall = ballOwner !== null && ballOwner.side !== p.side;
  if (opponentHasBall && frame.pass && p.stumble <= 0) tackle(state, p, ballOwner);
  if (opponentHasBall && frame.shootHeld) {
    // Press: close down the carrier, cutting off where he is going.
    const tx = ballOwner.x + ballOwner.vx * 0.3 - p.x;
    const ty = ballOwner.y + ballOwner.vy * 0.3 - p.y;
    const d = Math.hypot(tx, ty) || 1;
    intent.dirX = tx / d;
    intent.dirY = ty / d;
    intent.sprint = true;
    p.pressing = true;
  }
  return intent;
}

/** A tackle by `p` on the carrier: wins the ball when close enough, otherwise a stumble. */
function tackle(state, p, carrier) {
  const d = Math.hypot(carrier.x - p.x, carrier.y - p.y);
  const won = d < TACKLE_REACH;
  if (won) {
    takePossession(state, p);
    carrier.kickCooldown = 0.6;
    carrier.stumble = 0.4;
  } else {
    p.stumble = TACKLE_STUMBLE;
    p.kickCooldown = Math.max(p.kickCooldown, TACKLE_STUMBLE);
  }
  emit(state, { type: 'tackle', playerId: p.id, side: p.side, won });
}

/** Move every player for one step. `mode`: 'play' (kicks allowed), 'restart' (taker stays put), 'still' (no kicks). */
function movePlayers(match, inputs, mode) {
  const state = match.state;
  const ballOwner = owner(state);
  const takerId = state.restart?.takerId ?? null;
  const chasers = [0, 1].map((side) => (humanIndexFor(state, side) >= 0 ? null : nearestTo(state, side, state.ball)));
  for (const p of state.players) {
    p.kickCooldown = Math.max(0, p.kickCooldown - STEP);
    p.stumble = Math.max(0, p.stumble - STEP);
    p.pressing = false;
    if (p.id === takerId) continue;
    const humanIndex = state.controlled.indexOf(p.id);
    let intent;
    if (humanIndex >= 0) {
      intent = humanIntent(state, humanIndex, p, inputs[humanIndex] ?? NO_INPUT, mode === 'play' ? owner(state) : null);
    } else {
      const ai = decide(p, state.teams[p.side], state.players, state.ball, ballOwner, chasers[p.side], match.rng);
      intent = { ...ai, kick: ai.kick ? { vel: ai.kick, kind: kickKind(state, p, ai.kick) } : null };
    }
    if (mode === 'play' && intent.kick && owner(state) === p) kick(state, p, intent.kick.vel, intent.kick.kind);
    if (p.stumble > 0) { intent.dirX = 0; intent.dirY = 0; intent.sprint = false; }
    movePlayer(p, intent.dirX, intent.dirY, intent.sprint, STEP);
    p.x = Math.max(-1.5, Math.min(PITCH.length + 1.5, p.x));
    p.y = Math.max(-1.5, Math.min(PITCH.width + 1.5, p.y));
    if (state.ball.ownerId === p.id) p.ownedTime += STEP;
  }
}

/** What a computer kick is, for the events: a shot towards goal, a clearance by the Goalkeeper, or a pass. */
function kickKind(state, p, vel) {
  if (p.role === 'GK') return 'clear';
  const goalX = state.teams[p.side].attacksRight ? PITCH.length : 0;
  const towardsGoal = (goalX - p.x) * vel.vx > 0 && Math.abs(goalX - p.x) < 30 && Math.abs(vel.vx) > 15;
  return towardsGoal ? 'shot' : vel.vz > 2 ? 'lob' : 'pass';
}

function resolvePossession(match) {
  const state = match.state;
  const ball = state.ball;
  const current = owner(state);
  if (current) {
    // A close opponent can take the ball off a carrier who has had it a moment; a presser more often.
    if (current.ownedTime > 0.5) {
      for (const p of state.players) {
        if (p.side === current.side || p.kickCooldown > 0) continue;
        const d = Math.hypot(p.x - ball.x, p.y - ball.y);
        const chance = p.pressing ? PRESS_STEAL_CHANCE : 0.05;
        if (d < (p.pressing ? PRESS_STEAL_RADIUS : STEAL_RADIUS) && nextRandom(match.rng) < chance) {
          takePossession(state, p);
          current.kickCooldown = 0.5;
          emit(state, { type: 'tackle', playerId: p.id, side: p.side, won: true });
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
  const ball = state.ball;
  const prev = { x: ball.x, y: ball.y, z: ball.z };
  updateControlled(state, inputs);
  movePlayers(match, inputs, 'play');
  if (ball.ownerId === null) {
    stepBall(ball, STEP);
    hitGoalFrame(prev, ball);
  } else {
    carryBall(state);
  }
  resolvePossession(match);
  if (ball.ownerId !== null) carryBall(state);
  recordPossession(state.stats, ball, owner(state)?.side);

  const out = ballOut(prev, ball);
  if (!out) return;
  if (out.type === 'goal') {
    const scoringSide = state.teams.find((t) => t.attacksRight === (out.end === 'right')).side;
    state.score[scoringSide] += 1;
    ball.ownerId = null;
    emit(state, { type: 'goal', side: scoringSide, scorerId: ball.lastTouchId, score: [...state.score] });
    state.phase = 'goal';
    state.phaseTime = 0;
    state.kickoffSide = 1 - scoringSide;
    return;
  }
  startRestart(match, restartFor(out, ball.lastTouchSide, state.teams));
}

/** Stop play for a Restart: the ball goes to its spot and the taker to the ball. */
function startRestart(match, restart) {
  const state = match.state;
  const { kind, side } = restart;
  let taker;
  const humanIndex = humanIndexFor(state, side);
  if (kind === 'goal-kick' && humanIndex < 0) taker = state.players.find((p) => p.side === side && p.role === 'GK');
  else taker = nearestTo(state, side, restart);
  // Into the pitch: throw-ins face across it, corners the goal mouth, goal kicks upfield.
  const intoX = kind === 'throw-in' ? 0 : PITCH.length / 2 - restart.x;
  const intoY = kind === 'goal-kick' ? 0 : PITCH.width / 2 - restart.y;
  const d = Math.hypot(intoX, intoY) || 1;
  Object.assign(taker, {
    x: restart.x - (intoX / d) * 0.6, y: restart.y - (intoY / d) * 0.6, vx: 0, vy: 0,
    facingX: intoX / d, facingY: intoY / d, kickCooldown: 0, stumble: 0,
  });
  Object.assign(state.ball, { x: restart.x, y: restart.y, z: 0, vx: 0, vy: 0, vz: 0 });
  state.ball.ownerId = taker.id;
  state.ball.lastTouchSide = side;
  state.ball.lastTouchId = taker.id;
  state.restart = { ...restart, takerId: taker.id };
  state.phase = 'restart';
  state.phaseTime = 0;
  if (humanIndex >= 0) {
    state.controlled[humanIndex] = taker.id;
    state.humans[humanIndex].charge = 0;
    state.humans[humanIndex].manualHold = MANUAL_SWITCH_HOLD;
  }
  emit(state, { type: 'restart', kind, side });
}

/** A step of a Restart: everyone takes position; the taker aims (a human) and plays the ball. */
function restartStep(match, inputs) {
  const state = match.state;
  const restart = state.restart;
  const taker = state.players[restart.takerId];
  const team = state.teams[taker.side];
  updateControlled(state, inputs);
  movePlayers(match, inputs, 'restart');

  const humanIndex = state.controlled.indexOf(taker.id);
  let vel = null;
  let kind = restart.kind === 'throw-in' ? 'throw' : 'pass';
  if (humanIndex >= 0) {
    const frame = inputs[humanIndex] ?? NO_INPUT;
    const human = state.humans[humanIndex];
    const len = Math.hypot(frame.moveX ?? 0, frame.moveY ?? 0);
    if (len > 0.1) { taker.facingX = frame.moveX / len; taker.facingY = frame.moveY / len; }
    if ((frame.pass || frame.lob) && restart.kind === 'throw-in') {
      vel = humanThrow(state, humanIndex, taker, frame, !!frame.lob);
    } else if (frame.pass || frame.lob) {
      vel = humanPass(state, humanIndex, taker, frame, !!frame.lob || restart.kind === 'corner');
      if (frame.lob) kind = 'lob';
    } else if (frame.shoot || (!frame.shootHeld && human.charge > 0)) {
      vel = shotVelocity(taker, frame, frame.shoot ? QUICK_SHOT_CHARGE : human.charge);
      kind = 'shot';
    } else if (frame.shootHeld) {
      human.charge = Math.min(1, human.charge + STEP / CHARGE_TIME);
    } else if (state.phaseTime >= HUMAN_RESTART_TIMEOUT) {
      vel = restartKick(taker, team, state.players, restart.kind, match.rng);
    }
    if (vel && kind === 'shot' && restart.kind === 'throw-in') {
      vel = throwTo(taker.x, taker.y, taker.x + vel.vx * 1.2, taker.y + vel.vy * 1.2);
      kind = 'throw';
    }
    if (vel) human.charge = 0;
  } else if (state.phaseTime >= RESTART_PAUSE) {
    vel = restartKick(taker, team, state.players, restart.kind, match.rng);
  }
  if (!vel) return;
  state.phase = 'play';
  state.phaseTime = 0;
  state.restart = null;
  kick(state, taker, vel, kind);
  if (restart.kind === 'throw-in') state.ball.z = 1.8;
}
