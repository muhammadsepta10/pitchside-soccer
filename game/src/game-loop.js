// The game loop: advances the Match simulation in fixed steps from real time with each human's
// input, moves the camera, and draws each animation frame. One loop runs one Match; it can be
// paused, resumed and stopped.
import { createMatch, stepMatch, readMatch, STEP } from './sim/match.js';
import { dressedClub } from './data/clubs.js';
import { createCamera, followCamera, snapCamera, makeView, cameraTarget } from './camera.js';
import { player1Frame, player2Frame, clearPresses, createMouse } from './input.js';
import { drawFrame } from './render/frame.js';

const MAX_STEPS_PER_FRAME = 8;
const mice = new WeakMap();

/** The one mouse listener for `canvas` (Single Player aiming), made on first use. */
function mouseFor(canvas) {
  if (!mice.has(canvas)) mice.set(canvas, createMouse(canvas));
  return mice.get(canvas);
}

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

/** [home, away] Clubs of the Match in `state`, each dressed in the kit its Team wears. */
export function matchClubs(state) {
  return state.teams.map((team) => dressedClub(team.club, team.kit));
}

/**
 * Play a Match from `setup` (see createMatch) on `canvas`, reading each human's keys from
 * `keyboard`. `onPhase(phase, state, clubs)` is told whenever the phase changes. With
 * `options.attract` the Match plays itself behind the title screen with no HUD.
 * Returns the session: { state(), clubs, pause(), resume(), paused(), stop() }.
 */
export function startMatch(canvas, keyboard, setup, onPhase = () => {}, options = {}) {
  const ctx = canvas.getContext('2d');
  const match = createMatch(setup);
  const state = readMatch(match);
  const clubs = matchClubs(state);
  const mouse = setup.mode === 'single' && !options.attract ? mouseFor(canvas) : null;
  let view = null;
  const camera = createCamera();
  snapCamera(camera, cameraTarget(state));
  let last = null;
  let carry = 0;
  let clock = 0;
  let phase = null;
  let paused = false;
  let running = true;

  function frame(now) {
    if (!running) return;
    const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused) {
      clock += dt;
      carry += dt;
      let steps = 0;
      while (carry >= STEP && steps < MAX_STEPS_PER_FRAME) {
        const inputs = options.attract ? [] : state.humans.map((_, i) => (i === 0 ? player1Frame(keyboard, mouse, view) : player2Frame(keyboard)));
        stepMatch(match, inputs);
        carry -= STEP;
        steps += 1;
      }
      if (steps === MAX_STEPS_PER_FRAME) carry = 0;
      if (state.phase !== phase) {
        phase = state.phase;
        onPhase(phase, state, clubs);
      }
      followCamera(camera, cameraTarget(state), dt);
    }
    fitCanvas(canvas);
    view = makeView(camera, canvas.width, canvas.height);
    drawFrame(ctx, view, state, clubs, clock, { hud: !options.attract });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    clubs,
    state: () => state,
    paused: () => paused,
    pause() { paused = true; },
    resume() {
      paused = false;
      last = null;
      clearPresses(keyboard);
    },
    stop() { running = false; },
  };
}
