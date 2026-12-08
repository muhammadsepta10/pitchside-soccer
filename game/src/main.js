// Entry point: either plays a Match (Single Player, Harbor City FC v Redcliff Athletic) or, with
// ?shot=<scene>&seed=<n>, draws one frozen screenshot scene.
import { clubById } from './data/clubs.js';
import { createKeyboard } from './input.js';
import { startGameLoop, fitCanvas } from './game-loop.js';
import { stageShot, SHOT_SETUP } from './shots.js';
import { createCamera, snapCamera, makeView } from './camera.js';
import { drawFrame } from './render/frame.js';
import { clockLabel } from './render/hud.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '', 10) || 1;

if (shot) {
  const { state, focus } = stageShot(shot, seed);
  const clubs = [clubById(SHOT_SETUP.homeClub), clubById(SHOT_SETUP.awayClub)];
  const camera = createCamera();
  snapCamera(camera, focus);
  fitCanvas(canvas);
  drawFrame(canvas.getContext('2d'), makeView(camera, canvas.width, canvas.height), state, clubs, 1.3, { hint: shot === 'play' });
  document.documentElement.dataset.shotReady = 'true';
} else {
  const setup = { homeClub: 'harbor', awayClub: 'redcliff', mode: 'single', difficulty: 'normal', matchLengthMinutes: 10, seed };
  setup.clubs = [clubById(setup.homeClub), clubById(setup.awayClub)];
  const keyboard = createKeyboard(window);
  canvas.focus();
  startGameLoop(canvas, keyboard, setup, (phase, state) => {
    const score = `${setup.clubs[0].name} ${state.score[0]}, ${setup.clubs[1].name} ${state.score[1]}`;
    if (phase === 'kickoff') status.textContent = `Kick off. ${score}.`;
    if (phase === 'goal') status.textContent = `Goal! ${score}, ${clockLabel(state.minute)}.`;
    if (phase === 'fulltime') status.textContent = `Full Time. ${score}. Press Enter to play again.`;
  });
}
