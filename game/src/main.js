// Entry point. Normally: the title screen over a Match that plays itself, the menus, then the
// chosen Match with pause, half-time and Full Time screens. `?play` skips the menus
// (optionally &mode=two&home=<club>&away=<club>&length=<minutes>). With ?shot=<scene>&seed=<n> it
// draws one frozen screenshot scene instead (see shots.js; menu scenes: title, mode, clubs,
// setup, pause, halftime).
import { CLUB_IDS } from './data/clubs.js';
import { createKeyboard, clearPresses } from './input.js';
import { startMatch, fitCanvas, matchClubs } from './game-loop.js';
import { stageShot, SHOT_SETUP } from './shots.js';
import { createCamera, snapCamera, makeView } from './camera.js';
import { createMatch, stepMatch, readMatch } from './sim/match.js';
import { createScreens } from './screens.js';
import { drawFrame } from './render/frame.js';
import { clockLabel } from './render/hud.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const root = document.getElementById('screens');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '', 10) || 1;
const MENU_SHOTS = new Set(['title', 'mode', 'clubs', 'setup', 'pause', 'halftime']);

if (shot) drawShot(shot);
else runGame();

/** One frozen scene for a screenshot. */
function drawShot(name) {
  const screens = createScreens(root, { onKickOff() {}, onResume() {}, onQuit() {}, onPlayAgain() {}, onMenu() {} });
  let state;
  let focus;
  let hud = true;
  if (MENU_SHOTS.has(name) && name !== 'pause') {
    // A computer-versus-computer Match behind the menus, stopped at a lively moment.
    const match = createMatch({ ...SHOT_SETUP, mode: 'watch', seed });
    state = readMatch(match);
    const until = name === 'halftime' ? (target) => target.minute >= 45 || target.phase === 'halftime' : (target) => target.step > 60 * 40;
    while (!until(state) && state.phase !== 'fulltime') stepMatch(match, []);
    focus = { x: state.ball.x, y: state.ball.y };
    hud = name === 'halftime';
  } else {
    ({ state, focus } = stageShot(name === 'pause' ? 'play' : name, seed));
  }
  const clubs = matchClubs(state);
  const camera = createCamera();
  snapCamera(camera, focus);
  fitCanvas(canvas);
  drawFrame(canvas.getContext('2d'), makeView(camera, canvas.width, canvas.height), state, clubs, 1.3, { hint: name === 'play', hud });
  if (name === 'fulltime') screens.fullTime(state, clubs);
  else if (name === 'halftime') screens.halfTime(state, clubs);
  else if (name === 'pause') screens.pause(1);
  else if (MENU_SHOTS.has(name)) screens[name]();
  document.documentElement.dataset.shotReady = 'true';
}

function randomSeed() {
  return Math.floor(Math.random() * 1e9) + 1;
}

/** The game as a player meets it: title, menus, Match, Full Time, again. */
function runGame() {
  const keyboard = createKeyboard(window);
  let session = null;
  let lastChoice = null;

  const screens = createScreens(root, {
    onKickOff: kickOff,
    onResume: resume,
    onQuit: toTitle,
    onPlayAgain: () => kickOff(lastChoice),
    onMenu: toTitle,
  });

  function attract() {
    session?.stop();
    keyboard.active = false;
    const home = CLUB_IDS[Math.floor(Math.random() * CLUB_IDS.length)];
    const away = CLUB_IDS.filter((id) => id !== home)[Math.floor(Math.random() * (CLUB_IDS.length - 1))];
    session = startMatch(canvas, keyboard, { homeClub: home, awayClub: away, mode: 'watch', matchLengthMinutes: 20, seed: randomSeed() }, () => {}, { attract: true });
  }

  function toTitle() {
    attract();
    screens.title();
    status.textContent = 'Pitchside Soccer. Press Enter to play.';
  }

  function kickOff(choice) {
    lastChoice = choice;
    session?.stop();
    screens.hide();
    keyboard.active = true;
    clearPresses(keyboard);
    canvas.focus();
    session = startMatch(canvas, keyboard, { ...choice, seed: params.has('seed') ? seed : randomSeed() }, onPhase);
  }

  function onPhase(phase, state, clubs) {
    const score = `${clubs[0].name} ${state.score[0]}, ${clubs[1].name} ${state.score[1]}`;
    if (screens.current() === 'halftime' && phase !== 'halftime') screens.hide();
    if (phase === 'kickoff') status.textContent = `Kick off. ${score}.`;
    if (phase === 'goal') status.textContent = `Goal! ${score}, ${clockLabel(state.minute)}.`;
    if (phase === 'halftime') {
      status.textContent = `Half Time. ${score}.`;
      screens.halfTime(state, clubs);
    }
    if (phase === 'fulltime') {
      status.textContent = `Full Time. ${score}.`;
      keyboard.active = false;
      screens.fullTime(state, clubs);
    }
  }

  function pause() {
    session.pause();
    keyboard.active = false;
    screens.pause(session.state().humans.length);
    status.textContent = 'Paused.';
  }

  function resume() {
    const halfTime = session.state().phase === 'halftime';
    if (halfTime) screens.halfTime(session.state(), session.clubs);
    else screens.hide();
    keyboard.active = true;
    session.resume();
    canvas.focus();
  }

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' && e.code !== 'KeyP') return;
    const on = screens.current();
    const playing = session && keyboard.active && (on === null || on === 'halftime');
    if (playing) pause();
    else if (on === 'pause') resume();
    else if (e.code === 'Escape') screens.back();
    else return;
    e.preventDefault();
  });

  if (params.has('play')) {
    const pick = (key, fallback) => (CLUB_IDS.includes(params.get(key)) ? params.get(key) : fallback);
    kickOff({
      mode: params.get('mode') === 'two' ? 'two' : 'single',
      homeClub: pick('home', 'harbor'),
      awayClub: pick('away', 'redcliff'),
      difficulty: ['easy', 'normal', 'hard'].includes(params.get('difficulty')) ? params.get('difficulty') : 'normal',
      matchLengthMinutes: [5, 10, 20].includes(Number(params.get('length'))) ? Number(params.get('length')) : 10,
    });
  } else {
    toTitle();
  }
}
