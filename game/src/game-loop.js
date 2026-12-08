// The game loop: advances the Match simulation in fixed steps from real time, moves the camera,
// and draws each animation frame.
import { createMatch, stepMatch, readMatch, STEP } from './sim/match.js';
import { createCamera, followCamera, snapCamera, makeView } from './camera.js';
import { player1Frame, consumePress, createMouse } from './input.js';
import { drawFrame } from './render/frame.js';

const MAX_STEPS_PER_FRAME = 8;

/** Size the canvas backing store to its CSS size times the device pixel ratio. */
export function fitCanvas(canvas) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}

/** Where the camera looks: between the ball and Player 1's Controlled Player, leaning to the ball. */
export function cameraFocus(state) {
  const ball = state.ball;
  const id = state.controlled[0];
  if (id === null || id === undefined) return { x: ball.x, y: ball.y };
  const p = state.players[id];
  return { x: ball.x * 0.65 + p.x * 0.35, y: ball.y * 0.65 + p.y * 0.35 };
}

/**
 * Run a Match from `setup` on `canvas` with `keyboard` for Player 1; Enter after Full Time starts
 * a new Match. `onPhase(phase)` is told when the phase changes.
 */
export function startGameLoop(canvas, keyboard, setup, onPhase = () => {}) {
  const ctx = canvas.getContext('2d');
  let match = createMatch(setup);
  const mouse = setup.mode === 'single' ? createMouse(canvas) : null;
  let view = null;
  const camera = createCamera();
  snapCamera(camera, cameraFocus(readMatch(match)));
  let last = null;
  let carry = 0;
  let clock = 0;
  let phase = null;

  function frame(now) {
    const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += dt;
    carry += dt;
    let state = readMatch(match);
    if (state.phase === 'fulltime' && consumePress(keyboard, 'Enter')) {
      match = createMatch({ ...setup, seed: setup.seed + state.step });
      state = readMatch(match);
      snapCamera(camera, cameraFocus(state));
    }
    let steps = 0;
    while (carry >= STEP && steps < MAX_STEPS_PER_FRAME) {
      stepMatch(match, [player1Frame(keyboard, mouse, view)]);
      carry -= STEP;
      steps += 1;
    }
    if (steps === MAX_STEPS_PER_FRAME) carry = 0;
    if (state.phase !== phase) {
      phase = state.phase;
      onPhase(phase, state);
    }
    followCamera(camera, cameraFocus(state), dt);
    fitCanvas(canvas);
    view = makeView(camera, canvas.width, canvas.height);
    drawFrame(ctx, view, state, setup.clubs, clock, { hint: true });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
