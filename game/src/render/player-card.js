// The name card in the bottom-left corner for each human's Controlled Player: the human's badge,
// the shirt number in the Team's kit and the player's name, like a broadcast caption.
import { HUMAN_MARKER_COLOURS } from './players.js';

const FONT = '"Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif';

/** Draw one card per human, Player 1 lowest. */
export function drawControlledCards(ctx, view, state, clubs) {
  const u = view.height / 720;
  const h = 34 * u;
  state.controlled.forEach((id, i) => {
    if (id === null || id === undefined) return;
    const p = state.players[id];
    const club = clubs[p.side];
    const kit = club.kit ?? club.home;
    const x = 22 * u;
    const y = view.height - 22 * u - h - i * (h + 8 * u);
    const name = (p.name ?? `Player ${p.number}`).toUpperCase();
    ctx.save();
    ctx.font = `800 ${17 * u}px ${FONT}`;
    const w = 104 * u + ctx.measureText(name).width;
    ctx.fillStyle = 'rgba(8,12,20,0.78)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6 * u);
    ctx.fill();
    // The human's badge in his marker colour.
    ctx.fillStyle = HUMAN_MARKER_COLOURS[i];
    ctx.beginPath();
    ctx.roundRect(x, y, 38 * u, h, [6 * u, 0, 0, 6 * u]);
    ctx.fill();
    ctx.fillStyle = '#0b1222';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${16 * u}px ${FONT}`;
    ctx.fillText(`P${i + 1}`, x + 19 * u, y + h / 2 + u);
    // Shirt number on a chip in the kit worn.
    ctx.fillStyle = kit.shirt;
    ctx.strokeStyle = kit.sleeves;
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.roundRect(x + 46 * u, y + 5 * u, 40 * u, h - 10 * u, 4 * u);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = kit.number;
    ctx.font = `900 ${17 * u}px ${FONT}`;
    ctx.fillText(String(p.number), x + 66 * u, y + h / 2 + u);
    ctx.fillStyle = '#f4f6fa';
    ctx.textAlign = 'left';
    ctx.font = `800 ${17 * u}px ${FONT}`;
    ctx.fillText(name, x + 96 * u, y + h / 2 + u);
    ctx.restore();
  });
}
