// The minimap in the bottom-right corner: the whole pitch from above with all 22 players in their
// kit colours, each human's Controlled Player ringed in his colour, and the ball.
import { PITCH } from '../sim/pitch.js';
import { HUMAN_MARKER_COLOURS } from './players.js';

/** Draw the minimap for `state` with `clubs` = [home, away] dressed Clubs. */
export function drawMinimap(ctx, view, state, clubs) {
  const u = view.height / 720;
  const w = 200 * u;
  const h = (w * PITCH.width) / PITCH.length;
  const pad = 8 * u;
  const x = view.width - w - 22 * u;
  const y = view.height - h - 22 * u;
  const sx = (px) => x + (px / PITCH.length) * w;
  const sy = (py) => y + (py / PITCH.width) * h;

  ctx.save();
  ctx.fillStyle = 'rgba(8,12,20,0.7)';
  ctx.beginPath();
  ctx.roundRect(x - pad, y - pad, w + pad * 2, h + pad * 2, 8 * u);
  ctx.fill();
  ctx.fillStyle = 'rgba(38,120,62,0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = Math.max(1, u);
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(sx(PITCH.length / 2), y);
  ctx.lineTo(sx(PITCH.length / 2), y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(sx(PITCH.length / 2), sy(PITCH.width / 2), (PITCH.centreCircleRadius / PITCH.length) * w, 0, Math.PI * 2);
  ctx.stroke();
  const boxTop = sy(PITCH.width / 2 - PITCH.penaltyAreaWidth / 2);
  const boxH = (PITCH.penaltyAreaWidth / PITCH.width) * h;
  const boxW = (PITCH.penaltyAreaDepth / PITCH.length) * w;
  ctx.strokeRect(x, boxTop, boxW, boxH);
  ctx.strokeRect(x + w - boxW, boxTop, boxW, boxH);

  const r = 3.4 * u;
  for (const p of state.players) {
    const club = clubs[p.side];
    ctx.fillStyle = p.role === 'GK' ? club.keeper : (club.kit ?? club.home).shirt;
    ctx.strokeStyle = '#0b1222';
    ctx.lineWidth = Math.max(1, 1.2 * u);
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  state.controlled.forEach((id, i) => {
    if (id === null || id === undefined) return;
    const p = state.players[id];
    ctx.strokeStyle = HUMAN_MARKER_COLOURS[i];
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), r + 2.6 * u, 0, Math.PI * 2);
    ctx.stroke();
  });
  const b = state.ball;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0b1222';
  ctx.lineWidth = Math.max(1, 1.2 * u);
  ctx.beginPath();
  ctx.arc(sx(Math.max(-1, Math.min(PITCH.length + 1, b.x))), sy(Math.max(0, Math.min(PITCH.width, b.y))), 2.8 * u + Math.min(2, b.z * 0.5) * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
