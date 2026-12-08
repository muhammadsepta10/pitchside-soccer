// Keyboard input: turns Player 1's keys into the Match simulation's input frames.
// Player 1: WASD move, Shift sprint, K shoot.

const P1 = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', shoot: 'KeyK' };
const GAME_KEYS = new Set([...Object.values(P1), 'ShiftLeft', 'ShiftRight', 'Enter', 'Space']);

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

/** Player 1's input frame for the next simulation step (a shoot press is used once). */
export function player1Frame(keyboard) {
  const k = keyboard.down;
  const moveX = (k.has(P1.right) ? 1 : 0) - (k.has(P1.left) ? 1 : 0);
  const moveY = (k.has(P1.down) ? 1 : 0) - (k.has(P1.up) ? 1 : 0);
  const len = Math.hypot(moveX, moveY) || 1;
  return {
    moveX: moveX / len,
    moveY: moveY / len,
    sprint: k.has('ShiftLeft') || k.has('ShiftRight'),
    shoot: consumePress(keyboard, P1.shoot),
  };
}
