// Keyboard input: turns each human's keys into the Match simulation's input frames.
// Player 1: WASD move, Shift sprint, J pass, K shoot, L lofted pass, Q switch.
// Player 2: arrows move, / sprint, , pass, . shoot, ; lofted pass, M switch.

const P1 = {
  up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: ['ShiftLeft', 'ShiftRight'],
  pass: 'KeyJ', shoot: 'KeyK', lob: 'KeyL', switch: 'KeyQ',
};
const P2 = {
  up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', sprint: ['Slash'],
  pass: 'Comma', shoot: 'Period', lob: 'Semicolon', switch: 'KeyM',
};
const GAME_KEYS = new Set([P1, P2].flatMap((keys) => Object.values(keys).flat()).concat(['Enter', 'Space']));

/** The keys of each human, for the menus and the pause screen: [{ action, p1, p2 }]. */
export const CONTROLS = Object.freeze([
  { action: 'Move', p1: 'W A S D', p2: 'Arrow keys' },
  { action: 'Sprint', p1: 'Shift', p2: '/' },
  { action: 'Pass / tackle', p1: 'J', p2: ',' },
  { action: 'Shoot (hold to charge) / press', p1: 'K', p2: '.' },
  { action: 'Lofted pass', p1: 'L', p2: ';' },
  { action: 'Switch player', p1: 'Q', p2: 'M' },
]);

/**
 * Listen to `target`'s keyboard events. While `keyboard.active` is true (a Match is being played)
 * the game's keys do nothing else in the page; otherwise they still work the menus.
 */
export function createKeyboard(target) {
  const keyboard = { down: new Set(), pressed: new Set(), active: true };
  target.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code) && keyboard.active) e.preventDefault();
    if (!keyboard.down.has(e.code)) keyboard.pressed.add(e.code);
    keyboard.down.add(e.code);
  });
  target.addEventListener('keyup', (e) => keyboard.down.delete(e.code));
  target.addEventListener('blur', () => keyboard.down.clear());
  return keyboard;
}

/** Forget every key press not yet used (after a pause or a menu). */
export function clearPresses(keyboard) {
  keyboard.pressed.clear();
}

/** True once for each press of `code`. */
export function consumePress(keyboard, code) {
  const was = keyboard.pressed.has(code);
  keyboard.pressed.delete(code);
  return was;
}

/** The input frame for one human's `keys` (presses are used once). */
function frameFor(keyboard, keys) {
  const k = keyboard.down;
  const moveX = (k.has(keys.right) ? 1 : 0) - (k.has(keys.left) ? 1 : 0);
  const moveY = (k.has(keys.down) ? 1 : 0) - (k.has(keys.up) ? 1 : 0);
  const len = Math.hypot(moveX, moveY) || 1;
  return {
    moveX: moveX / len,
    moveY: moveY / len,
    sprint: keys.sprint.some((code) => k.has(code)),
    pass: consumePress(keyboard, keys.pass),
    shoot: consumePress(keyboard, keys.shoot),
    shootHeld: k.has(keys.shoot),
    lob: consumePress(keyboard, keys.lob),
    switch: consumePress(keyboard, keys.switch),
  };
}

/** Player 1's input frame for the next simulation step. */
export function player1Frame(keyboard) {
  return frameFor(keyboard, P1);
}

/** Player 2's input frame for the next simulation step. */
export function player2Frame(keyboard) {
  return frameFor(keyboard, P2);
}
