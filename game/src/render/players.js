// Players: a small running figure per player in his Club's kit (Goalkeepers in their own colour),
// with shirt number, and a marker over each human's Controlled Player.

/** Drawn height of a player in metres (a little over life size, for readability). */
const FIGURE_HEIGHT = 2.05;
const SKIN = ['#f1c7a4', '#d9a273', '#a86b43', '#6e4329'];
export const HUMAN_MARKER_COLOURS = ['#2ee8ff', '#ff5ad1'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** One player at his feet position `foot` (projected), facing left or right, mid-stride `phase`. */
function drawFigure(ctx, foot, kit, number, facingX, phase, moving) {
  const s = foot.scale * FIGURE_HEIGHT; // pixels for the whole figure
  const x = foot.x;
  const y = foot.y;
  const stride = moving ? Math.sin(phase) : 0;
  const legW = s * 0.11;
  const hip = y - s * 0.47;
  const outline = 'rgba(10,14,20,0.85)';

  // Legs: socks below, shorts above.
  for (const side of [-1, 1]) {
    const swing = stride * side * s * 0.12;
    const lx = x + side * s * 0.07 + swing;
    ctx.fillStyle = kit.socks;
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1, s * 0.02);
    roundRect(ctx, lx - legW / 2, hip + s * 0.18, legW, s * 0.29, legW * 0.3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#121212';
    roundRect(ctx, lx - legW * 0.6 + facingX * legW * 0.25, y - s * 0.05, legW * 1.3, s * 0.06, s * 0.02);
    ctx.fill();
  }
  ctx.fillStyle = kit.shorts;
  roundRect(ctx, x - s * 0.15, hip - s * 0.02, s * 0.3, s * 0.21, s * 0.04);
  ctx.fill();
  ctx.stroke();

  // Arms then torso.
  for (const side of [-1, 1]) {
    const swing = -stride * side * s * 0.1;
    ctx.fillStyle = kit.sleeves;
    roundRect(ctx, x + side * s * 0.17 - s * 0.05 + swing * 0.4, hip - s * 0.3, s * 0.1, s * 0.26, s * 0.05);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = kit.shirt;
  roundRect(ctx, x - s * 0.17, hip - s * 0.33, s * 0.34, s * 0.36, s * 0.06);
  ctx.fill();
  ctx.stroke();
  if (s > 22) {
    ctx.fillStyle = kit.number;
    ctx.font = `800 ${Math.round(s * 0.2)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(number), x, hip - s * 0.15);
  }

  // Head.
  ctx.fillStyle = kit.skin;
  ctx.beginPath();
  ctx.arc(x + facingX * s * 0.02, hip - s * 0.42, s * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a1d14';
  ctx.beginPath();
  ctx.arc(x + facingX * s * 0.01, hip - s * 0.45, s * 0.095, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
}

/** Ground shadow under a player. */
function drawShadow(ctx, foot) {
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(foot.x + foot.scale * 0.35, foot.y, foot.scale * 0.65, foot.scale * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** The marker over a Controlled Player: a bobbing arrow in the human's colour. */
export function drawControlMarker(ctx, foot, humanIndex, time) {
  const s = foot.scale * FIGURE_HEIGHT;
  const x = foot.x;
  const y = foot.y - s * 1.12 + Math.sin(time * 5) * s * 0.04;
  const w = Math.max(9, s * 0.24);
  ctx.fillStyle = HUMAN_MARKER_COLOURS[humanIndex] ?? '#ffffff';
  ctx.strokeStyle = '#0a0e14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - w, y - w * 1.2);
  ctx.lineTo(x + w, y - w * 1.2);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.font = `800 ${Math.round(w * 1.1)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineWidth = 3;
  ctx.strokeText(`P${humanIndex + 1}`, x, y - w * 1.35);
  ctx.fillText(`P${humanIndex + 1}`, x, y - w * 1.35);
}

/** The kit `player` wears: the kit his Team wears (club.kit, else home), or the keeper's shirt for a Goalkeeper. */
export function kitFor(player, club) {
  const base = club.kit ?? club.home;
  const skin = SKIN[(player.number * 7 + player.side * 3) % SKIN.length];
  if (player.role !== 'GK') return { ...base, skin };
  return { shirt: club.keeper, sleeves: club.keeper, shorts: '#1a1a1a', socks: club.keeper, number: '#111111', skin };
}

/** Shadows for every player (drawn before anyone, so no shadow covers a body). */
export function drawPlayerShadows(ctx, view, players) {
  for (const p of players) drawShadow(ctx, view.project(p.x, p.y, 0));
}

/** One player. `time` drives his running stride. */
export function drawPlayer(ctx, view, player, club, time) {
  const foot = view.project(player.x, player.y, 0);
  const speed = Math.hypot(player.vx, player.vy);
  const phase = time * (6 + speed * 1.3) + player.id * 1.7;
  drawFigure(ctx, foot, kitFor(player, club), player.number, player.facingX >= 0 ? 1 : -1, phase, speed > 0.4);
}
