// Player movement: running speed, acceleration, sprint, and Stamina.

export const RUN_SPEED = 6.2;
export const SPRINT_SPEED = 8.6;
const ACCELERATION = 22;
const STAMINA_DRAIN = 0.09;
const STAMINA_RECOVERY = 0.05;
/** A player with no Stamina left runs at this share of a fresh player's speed. */
const TIRED_SPEED_SHARE = 0.65;

/**
 * Move `player` for `dt` seconds towards the wanted direction (`dirX`, `dirY`, length 0..1),
 * sprinting when `sprint` is set; drains or restores Stamina.
 */
export function movePlayer(player, dirX, dirY, sprint, dt) {
  const len = Math.hypot(dirX, dirY);
  const moving = len > 0.01;
  const sprinting = sprint && moving && player.stamina > 0.02;
  const fatigue = TIRED_SPEED_SHARE + (1 - TIRED_SPEED_SHARE) * player.stamina;
  const top = (sprinting ? SPRINT_SPEED : RUN_SPEED) * fatigue * Math.min(1, len);
  const wantX = moving ? (dirX / len) * top : 0;
  const wantY = moving ? (dirY / len) * top : 0;
  const dvx = wantX - player.vx;
  const dvy = wantY - player.vy;
  const dv = Math.hypot(dvx, dvy);
  const maxDv = ACCELERATION * dt;
  const k = dv > maxDv ? maxDv / dv : 1;
  player.vx += dvx * k;
  player.vy += dvy * k;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (moving) {
    player.facingX = dirX / len;
    player.facingY = dirY / len;
  }
  player.sprinting = sprinting;
  // Walking (or standing) restores Stamina fully; running without sprinting only slowly.
  const walking = Math.hypot(player.vx, player.vy) < RUN_SPEED * 0.6;
  player.stamina = sprinting
    ? Math.max(0, player.stamina - STAMINA_DRAIN * dt)
    : Math.min(1, player.stamina + STAMINA_RECOVERY * (walking ? 1 : 0.4) * dt);
}
