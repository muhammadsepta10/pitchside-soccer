// Keyboard and mouse input: turns a human's keys (and, in Single Player, the mouse) into the Match
// simulation's input frames.
// Player 1: WASD move, Shift sprint, J pass / tackle, K hold to charge a shot / press, L lofted
// pass, Q switch; left-click passes and right-click (hold) shoots towards the cursor.

/** Each human's keys, by KeyboardEvent.code. Another human reuses keyboardFrame with his own map. */
export const PLAYER_KEYS = Object.freeze({
  p1: Object.freeze({
    up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD',
    sprint: ['ShiftLeft', 'ShiftRight'],
    pass: 'KeyJ', shoot: 'KeyK', lob: 'KeyL', switch: 'KeyQ',
  }),
});

const GAME_KEYS = new Set(['Enter', 'Space']);
for (const keys of Object.values(PLAYER_KEYS)) {
  for (const code of Object.values(keys).flat()) GAME_KEYS.add(code);
}

/** Listen to `target`'s keyboard events. */
export function createKeyboard(target) {
  const keyboard = { down: new Set(), pressed: new Set() };
  target.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!keyboard.down.has(e.code)) keyboard.pressed.add(e.code);
    keyboard.down.add(e.code);
  });
  target.addEventListener('keyup', (e) => keyboard.down.delete(e.code));
  target.addEventListener('blur', () => keyboard.down.clear());
  return keyboard;
}

/** True once for each press of `code`. */
export function consumePress(keyboard, code) {
  const was = keyboard.pressed.has(code);
  keyboard.pressed.delete(code);
  return was;
}

/** The input frame for the next simulation step from a human's `keys` (presses are used once). */
export function keyboardFrame(keyboard, keys) {
  const k = keyboard.down;
  const moveX = (k.has(keys.right) ? 1 : 0) - (k.has(keys.left) ? 1 : 0);
  const moveY = (k.has(keys.down) ? 1 : 0) - (k.has(keys.up) ? 1 : 0);
  const len = Math.hypot(moveX, moveY) || 1;
  consumePress(keyboard, keys.shoot); // the shot follows the held key, not its press
  return {
    moveX: moveX / len,
    moveY: moveY / len,
    sprint: keys.sprint.some((code) => k.has(code)),
    pass: consumePress(keyboard, keys.pass),
    shootHeld: k.has(keys.shoot),
    lob: consumePress(keyboard, keys.lob),
    switch: consumePress(keyboard, keys.switch),
    aim: null,
  };
}

/** Listen to the mouse over `canvas` (Single Player): position in canvas pixels and buttons. */
export function createMouse(canvas) {
  const mouse = { x: 0, y: 0, leftPressed: false, rightDown: false, active: false };
  const place = (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) * canvas.width) / rect.width;
    mouse.y = ((e.clientY - rect.top) * canvas.height) / rect.height;
  };
  canvas.addEventListener('mousemove', place);
  canvas.addEventListener('mousedown', (e) => {
    place(e);
    mouse.active = true;
    if (e.button === 0) mouse.leftPressed = true;
    if (e.button === 2) mouse.rightDown = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) mouse.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', () => { mouse.rightDown = false; });
  return mouse;
}

/**
 * Player 1's input frame: his keys, plus in Single Player the mouse (`mouse`, with `view` the
 * current camera view to turn the cursor into a pitch point). Using a key again stops mouse aiming.
 */
export function player1Frame(keyboard, mouse = null, view = null) {
  const keys = PLAYER_KEYS.p1;
  if (mouse && [keys.pass, keys.shoot, keys.lob].some((code) => keyboard.pressed.has(code))) mouse.active = false;
  const frame = keyboardFrame(keyboard, keys);
  if (!mouse || !view) return frame;
  if (mouse.leftPressed) frame.pass = true;
  mouse.leftPressed = false;
  if (mouse.rightDown) frame.shootHeld = true;
  if (mouse.active) frame.aim = pitchPointAt(view, mouse.x, mouse.y);
  return frame;
}

/** The point on the grass (pitch metres) under canvas pixel (sx, sy), inverting view.project. */
export function pitchPointAt(view, sx, sy) {
  let x = 52.5;
  let y = 34;
  for (let i = 0; i < 12; i += 1) {
    const p = view.project(x, y, 0);
    const px = view.project(x + 1, y, 0);
    const py = view.project(x, y + 1, 0);
    const a = px.x - p.x; const b = py.x - p.x;
    const c = px.y - p.y; const d = py.y - p.y;
    const det = a * d - b * c;
    if (Math.abs(det) < 1e-9) break;
    const ex = sx - p.x;
    const ey = sy - p.y;
    x += (d * ex - b * ey) / det;
    y += (a * ey - c * ex) / det;
    y = Math.max(-20, Math.min(90, y));
  }
  return { x, y };
}
