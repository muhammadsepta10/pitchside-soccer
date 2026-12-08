// The stadium around the pitch: night sky, the far stand with its crowd, and the advertising
// boards along the far touchline. Everything is drawn in code.
import { PITCH } from '../sim/pitch.js';

const STAND_FRONT_Y = -7;
const STAND_BACK_Y = -34;
const STAND_TOP_Z = 17;
const STAND_LEFT = -40;
const STAND_RIGHT = PITCH.length + 40;
const CROWD_COLS = 220;
const CROWD_ROWS = 22;
const CROWD_COLOURS = ['#d7262e', '#f2f2f2', '#22409a', '#f7c823', '#3a3f4b', '#8c5a3c', '#e8c39e', '#1e2430', '#c94f2c', '#6b7a8f'];
const BOARD_TEXT = ['PITCHSIDE', 'SOCCER', 'KICK OFF', 'MATCHDAY'];

/** Stable pseudo-random 0..1 for a crowd seat, so the crowd does not flicker. */
function seatHash(i, j) {
  let h = Math.imul(i * 374761393 + j * 668265263, 1274126177);
  h ^= h >>> 13;
  h = Math.imul(h, 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function quad(ctx, view, a, b, c, d) {
  const pa = view.project(...a);
  const pb = view.project(...b);
  const pc = view.project(...c);
  const pd = view.project(...d);
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y);
  ctx.lineTo(pb.x, pb.y);
  ctx.lineTo(pc.x, pc.y);
  ctx.lineTo(pd.x, pd.y);
  ctx.closePath();
}

/** Sky, far stand with crowd (bobbing with `time` seconds), floodlight glow and boards. */
export function drawStadium(ctx, view, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, view.height);
  sky.addColorStop(0, '#0b1222');
  sky.addColorStop(0.5, '#18233a');
  sky.addColorStop(1, '#0d1a12');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, view.width, view.height);

  // Stand concrete.
  ctx.fillStyle = '#252b36';
  quad(ctx, view, [STAND_LEFT, STAND_FRONT_Y, 0], [STAND_RIGHT, STAND_FRONT_Y, 0], [STAND_RIGHT, STAND_BACK_Y, STAND_TOP_Z], [STAND_LEFT, STAND_BACK_Y, STAND_TOP_Z]);
  ctx.fill();

  // Crowd: one small figure per seat, coloured from a stable hash.
  for (let row = 0; row < CROWD_ROWS; row += 1) {
    const t = (row + 0.5) / CROWD_ROWS;
    const y = STAND_FRONT_Y + (STAND_BACK_Y - STAND_FRONT_Y) * t;
    const z = STAND_TOP_Z * t + 0.6;
    const left = view.project(STAND_LEFT, y, z);
    const right = view.project(STAND_RIGHT, y, z);
    const seatW = (right.x - left.x) / CROWD_COLS;
    if (right.x < 0 || left.x > view.width) continue;
    const size = Math.max(1.5, left.scale * 0.55);
    for (let col = 0; col < CROWD_COLS; col += 1) {
      const sx = left.x + seatW * (col + 0.5);
      if (sx < -4 || sx > view.width + 4) continue;
      const h = seatHash(col, row);
      if (h < 0.08) continue;
      const bob = Math.sin(time * 6 + h * 40) * size * 0.25;
      ctx.fillStyle = CROWD_COLOURS[Math.floor(h * 997) % CROWD_COLOURS.length];
      ctx.fillRect(sx - size * 0.45, left.y - size * 1.4 + bob, size * 0.9, size * 1.1);
      ctx.fillStyle = h > 0.5 ? '#e8c39e' : '#a8774f';
      ctx.fillRect(sx - size * 0.28, left.y - size * 2.0 + bob, size * 0.56, size * 0.56);
    }
  }

  // Roof edge and floodlight glow.
  const roof = view.project(PITCH.length / 2, STAND_BACK_Y, STAND_TOP_Z + 2);
  ctx.fillStyle = '#10141c';
  ctx.fillRect(0, 0, view.width, Math.max(0, roof.y));
  const glow = ctx.createRadialGradient(view.width / 2, roof.y, 10, view.width / 2, roof.y, view.width * 0.7);
  glow.addColorStop(0, 'rgba(255,255,235,0.10)');
  glow.addColorStop(1, 'rgba(255,255,235,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, view.width, view.height);

  // Apron of grass around the pitch.
  ctx.fillStyle = '#2c6a33';
  quad(ctx, view, [STAND_LEFT, STAND_FRONT_Y, 0], [STAND_RIGHT, STAND_FRONT_Y, 0], [STAND_RIGHT, PITCH.width + 20, 0], [STAND_LEFT, PITCH.width + 20, 0]);
  ctx.fill();
}

/** Advertising boards along the far touchline. */
export function drawBoards(ctx, view) {
  const y = -4;
  const panel = 15;
  for (let i = 0, x = -12; x < PITCH.length + 12; i += 1, x += panel) {
    const dark = i % 2 === 0;
    ctx.fillStyle = dark ? '#0f2a5c' : '#f7c823';
    quad(ctx, view, [x, y, 0], [x + panel, y, 0], [x + panel, y, 1], [x, y, 1]);
    ctx.fill();
    const mid = view.project(x + panel / 2, y, 0.5);
    ctx.fillStyle = dark ? '#ffffff' : '#0f2a5c';
    ctx.font = `800 ${Math.max(8, mid.scale * 0.62)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(BOARD_TEXT[i % BOARD_TEXT.length], mid.x, mid.y);
  }
}
