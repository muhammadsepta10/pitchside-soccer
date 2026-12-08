// The ball: a bright, outlined ball drawn larger than life so it reads at any size, with a shadow
// on the grass that shows its height.

const DRAWN_RADIUS_M = 0.3;
const MIN_RADIUS_PX = 4.5;

/** Shadow on the ground under the ball. */
export function drawBallShadow(ctx, view, ball) {
  const ground = view.project(ball.x, ball.y, 0);
  const r = Math.max(MIN_RADIUS_PX, ground.scale * DRAWN_RADIUS_M);
  const fade = Math.max(0.25, 1 - ball.z / 8);
  ctx.fillStyle = `rgba(0,0,0,${0.4 * fade})`;
  ctx.beginPath();
  ctx.ellipse(ground.x, ground.y, r * (1 + ball.z * 0.06), r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** The ball itself at its height. */
export function drawBall(ctx, view, ball) {
  const p = view.project(ball.x, ball.y, ball.z + 0.11);
  const r = Math.max(MIN_RADIUS_PX, p.scale * DRAWN_RADIUS_M);
  const shine = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
  shine.addColorStop(0, '#ffffff');
  shine.addColorStop(0.7, '#f2f2f2');
  shine.addColorStop(1, '#bfc6cc');
  ctx.fillStyle = shine;
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = Math.max(1.2, r * 0.2);
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Panels.
  ctx.fillStyle = '#1b1b1b';
  ctx.beginPath();
  ctx.arc(p.x + r * 0.1, p.y + r * 0.05, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
}
