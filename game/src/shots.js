// The screenshot scenes behind ?shot=<scene>&seed=<n>. Each builds a real Match through the
// Match simulation, steered for Player 1 by a simple autopilot, and stops on a deterministic frame:
//   start    – the kickoff line-up
//   play     – live play, ball in the air near a goal, full HUD
//   fulltime – the Full Time message after a whole computer-versus-computer Match
import { createMatch, stepMatch, readMatch } from './sim/match.js';
import { PITCH } from './sim/pitch.js';

export const SHOT_SETUP = Object.freeze({ homeClub: 'harbor', awayClub: 'redcliff', mode: 'single', difficulty: 'normal', matchLengthMinutes: 10 });

/** Player 1 as a plain human would play: run at the ball, carry it at goal, shoot in range. */
export function autopilot(state) {
  const id = state.controlled[0];
  if (id === null || id === undefined) return {};
  const me = state.players[id];
  const ball = state.ball;
  const attacksRight = state.teams[me.side].attacksRight;
  const goalX = attacksRight ? PITCH.length : 0;
  let tx = ball.x;
  let ty = ball.y;
  let shoot = false;
  if (ball.ownerId === me.id) {
    const toGoal = Math.hypot(goalX - me.x, PITCH.width / 2 - me.y);
    tx = goalX;
    // In range, turn towards the far corner and shoot once facing it.
    const inside = 0.5 + (Math.floor(state.step / 97) % 4) * 0.8;
    const corner = PITCH.width / 2 + (me.y < PITCH.width / 2 ? 1 : -1) * (PITCH.goalWidth / 2 - inside);
    ty = toGoal < 24 ? corner : PITCH.width / 2 + (me.y - PITCH.width / 2) * 0.4;
    const aim = Math.hypot(tx - me.x, ty - me.y) || 1;
    const facingCorner = (me.facingX * (tx - me.x) + me.facingY * (ty - me.y)) / aim > 0.995;
    shoot = toGoal < 21 && facingCorner;
  }
  const dx = tx - me.x;
  const dy = ty - me.y;
  const d = Math.hypot(dx, dy) || 1;
  return { moveX: dx / d, moveY: dy / d, sprint: d > 6 && me.stamina > 0.4, shoot };
}

function looksLive(state) {
  const b = state.ball;
  // Towards the goal the home Team attacks (it switches ends at half-time).
  const forward = state.teams[0].attacksRight ? 1 : -1;
  const fromGoal = forward > 0 ? PITCH.length - b.x : b.x;
  const nearGoal = fromGoal > 6 && fromGoal < 17;
  const central = Math.abs(b.y - PITCH.width / 2) < 12;
  const shotAtGoal = b.vx * forward > 12 && b.z > 0.95 && b.vz < 0.6 && state.ball.lastTouchSide === 0;
  return state.phase === 'play' && shotAtGoal && nearGoal && central && state.minute > 20 && state.score[0] + state.score[1] > 0;
}

/**
 * Build scene `name` for `seed`: { state, focus } where focus is the pitch point the camera
 * frames. Unknown names give the start scene.
 */
export function stageShot(name, seed) {
  const match = createMatch({ ...SHOT_SETUP, seed });
  const state = readMatch(match);
  if (name === 'play') {
    const limit = 75 * 60 * (SHOT_SETUP.matchLengthMinutes * 60) / 90; // steps until 75'
    for (let i = 0; i < limit && !looksLive(state); i += 1) stepMatch(match, [autopilot(state)]);
    return { state, focus: { x: state.ball.x, y: state.ball.y } };
  }
  if (name === 'fulltime') {
    // A whole Match between two computer-run Teams.
    const full = createMatch({ ...SHOT_SETUP, mode: 'watch', seed });
    const end = readMatch(full);
    while (end.phase !== 'fulltime') stepMatch(full, []);
    return { state: end, focus: { x: PITCH.length / 2, y: PITCH.width / 2 } };
  }
  return { state, focus: { x: PITCH.length / 2, y: PITCH.width / 2 } };
}
