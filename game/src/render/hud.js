// The heads-up display: broadcast scoreboard with crests and the Clock, the controls hint, and
// the kickoff and goal banners.
import { drawCrest } from './crest.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function panel(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function text(ctx, value, x, y, size, colour, weight = 800, align = 'center') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

/** The Clock as shown: whole football minutes with a prime, e.g. 37'. */
export function clockLabel(minute) {
  return `${Math.floor(minute)}'`;
}

/** Scoreboard in the top-left corner: both Clubs, the score and the Clock. */
export function drawScoreboard(ctx, view, state, clubs) {
  const u = view.height / 720;
  const x = 22 * u;
  const y = 20 * u;
  const h = 44 * u;
  const teamW = 106 * u;
  const scoreW = 74 * u;
  const clockW = 70 * u;
  const total = teamW * 2 + scoreW + clockW;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12 * u;
  panel(ctx, x, y, total, h, 8 * u, '#0e1626');
  ctx.restore();
  // Each Club's crest, a strip in the kit it wears, and its short name.
  for (const side of [0, 1]) {
    const club = clubs[side];
    const kit = club.kit ?? club.home;
    const bx = side === 0 ? x : x + teamW + scoreW;
    ctx.fillStyle = kit.shirt;
    ctx.fillRect(bx + (side === 0 ? 0 : teamW - 4 * u), y + 8 * u, 4 * u, h - 16 * u);
    drawCrest(ctx, club, bx + (side === 0 ? 22 * u : teamW - 22 * u), y + h / 2, 32 * u);
    text(ctx, club.shortName, bx + teamW / 2 + (side === 0 ? 14 * u : -14 * u), y + h / 2 + u, 21 * u, '#ffffff');
  }
  panel(ctx, x + teamW, y + 5 * u, scoreW, h - 10 * u, 6 * u, '#f4f6fa');
  text(ctx, `${state.score[0]} - ${state.score[1]}`, x + teamW + scoreW / 2, y + h / 2 + u, 24 * u, '#0e1626', 900);
  panel(ctx, x + teamW * 2 + scoreW, y, clockW, h, 8 * u, '#2bd46b');
  text(ctx, clockLabel(state.minute), x + teamW * 2 + scoreW + clockW / 2, y + h / 2 + u, 23 * u, '#08210f', 900);
}

/**
 * Under a Controlled Player (feet at projected `foot`): his Stamina bar, and while a shot is being
 * charged (`charge` 0..1) the power meter beneath it. `colour` is the human's marker colour.
 */
export function drawPlayerGauges(ctx, view, foot, stamina, charge, colour) {
  const u = view.height / 720;
  const w = Math.max(34 * u, foot.scale * 1.9);
  const h = Math.max(5 * u, foot.scale * 0.16);
  const x = foot.x - w / 2;
  const y = foot.y + Math.max(7 * u, foot.scale * 0.35);
  panel(ctx, x - 2 * u, y - 2 * u, w + 4 * u, h + 4 * u, 3 * u, 'rgba(8,12,20,0.75)');
  ctx.fillStyle = stamina > 0.5 ? colour : stamina > 0.25 ? '#f7c823' : '#ff5a4a';
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, stamina)), h);
  if (charge <= 0) return;
  const py = y + h + 5 * u;
  const ph = h * 1.6;
  panel(ctx, x - 2 * u, py - 2 * u, w + 4 * u, ph + 4 * u, 3 * u, 'rgba(8,12,20,0.8)');
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#2bd46b');
  grad.addColorStop(0.6, '#f7c823');
  grad.addColorStop(1, '#ff3b30');
  ctx.fillStyle = grad;
  ctx.fillRect(x, py, w * Math.min(1, charge), ph);
}

/** The controls for Player 1 along the bottom edge. */
export function drawControlsHint(ctx, view) {
  const u = view.height / 720;
  const label = 'P1  WASD move · Shift sprint · J pass/tackle · K hold shoot/press · L lob · Q switch · Mouse: L pass, R shoot';
  ctx.font = `700 ${14 * u}px ${FONT}`;
  const w = ctx.measureText(label).width + 28 * u;
  panel(ctx, view.width / 2 - w / 2, view.height - 40 * u, w, 26 * u, 13 * u, 'rgba(8,12,20,0.62)');
  text(ctx, label, view.width / 2, view.height - 27 * u, 14 * u, '#e8eef7', 700);
}

/** A wide banner across the middle (KICK OFF, GOAL!). */
export function drawBanner(ctx, view, title, subtitle, accent) {
  const u = view.height / 720;
  const h = 96 * u;
  const y = view.height * 0.72 - h / 2;
  const grad = ctx.createLinearGradient(0, 0, view.width, 0);
  grad.addColorStop(0, 'rgba(8,12,20,0)');
  grad.addColorStop(0.2, 'rgba(8,12,20,0.82)');
  grad.addColorStop(0.8, 'rgba(8,12,20,0.82)');
  grad.addColorStop(1, 'rgba(8,12,20,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, y, view.width, h);
  ctx.fillStyle = accent;
  ctx.fillRect(view.width * 0.2, y, view.width * 0.6, 3 * u);
  ctx.fillRect(view.width * 0.2, y + h - 3 * u, view.width * 0.6, 3 * u);
  text(ctx, title, view.width / 2, y + h * 0.42, 50 * u, '#ffffff', 900);
  if (subtitle) text(ctx, subtitle, view.width / 2, y + h * 0.8, 17 * u, accent, 700);
}
