// One rendered frame of a Match: stadium, pitch, goals, players and ball in depth order, then the
// HUD (scoreboard, minimap, Controlled Player names) and any banner for the current phase. The
// half-time and Full Time screens are drawn over it by the screens module.
import { drawStadium, drawBoards } from './stadium.js';
import { drawPitch, drawGoal } from './pitch.js';
import { drawPlayer, drawPlayerShadows, drawControlMarker, HUMAN_MARKER_COLOURS } from './players.js';
import { drawBall, drawBallShadow } from './ball.js';
import { drawScoreboard, drawControlsHint, drawBanner, drawPlayerGauges } from './hud.js';
import { drawMinimap } from './minimap.js';
import { drawControlledCards } from './player-card.js';

const RESTART_TITLES = { 'throw-in': 'THROW-IN', corner: 'CORNER', 'goal-kick': 'GOAL KICK' };

/** How a goal's scorer is named on screen. */
export function scorerLabel(state, clubs, goal) {
  const scorer = state.players[goal.scorerId];
  if (!scorer) return clubs[goal.side].shortName;
  const own = scorer.side !== goal.side ? ' (og)' : '';
  return `${scorer.name ?? `#${scorer.number} ${clubs[scorer.side].shortName}`}${own}`;
}

/**
 * Draw `state` (the Match's readable state) through `view`. `clubs` = [home, away] Clubs dressed
 * in the kit each Team wears (see dressedClub), `time` = seconds for animation, `options.hint`
 * shows the controls hint, `options.hud === false` leaves out the HUD and banners (title screen).
 */
export function drawFrame(ctx, view, state, clubs, time, options = {}) {
  drawStadium(ctx, view, time);
  drawBoards(ctx, view);
  drawPitch(ctx, view);
  drawGoal(ctx, view, 0);
  drawGoal(ctx, view, 1);

  drawPlayerShadows(ctx, view, state.players);
  drawBallShadow(ctx, view, state.ball);
  const ballDrawn = { y: state.ball.y, isBall: true };
  const order = [...state.players, ballDrawn].sort((a, b) => a.y - b.y);
  for (const item of order) {
    if (item.isBall) drawBall(ctx, view, state.ball);
    else drawPlayer(ctx, view, item, clubs[item.side], time);
  }
  if (options.hud === false) return;
  state.controlled.forEach((id, i) => {
    if (id === null) return;
    const p = state.players[id];
    const foot = view.project(p.x, p.y, 0);
    drawControlMarker(ctx, foot, i, time);
    drawPlayerGauges(ctx, view, foot, p.stamina, state.humans?.[i]?.charge ?? 0, HUMAN_MARKER_COLOURS[i]);
  });

  drawScoreboard(ctx, view, state, clubs);
  if (options.hint) drawControlsHint(ctx, view);
  if (state.phase !== 'fulltime' && state.phase !== 'halftime') {
    drawMinimap(ctx, view, state, clubs);
    drawControlledCards(ctx, view, state, clubs);
  }

  if (state.phase === 'kickoff') {
    const sub = state.step < 2
      ? `${clubs[0].name}  v  ${clubs[1].name}`
      : `${clubs[state.kickoffSide].name} kick off`;
    drawBanner(ctx, view, 'KICK OFF', sub, '#2bd46b');
  } else if (state.phase === 'goal') {
    const goal = state.events.findLast((e) => e.type === 'goal');
    drawBanner(ctx, view, 'GOAL!', `${scorerLabel(state, clubs, goal)}   ${goal.minute}'`, '#f7c823');
  } else if (state.phase === 'restart' && state.phaseTime < 1.2) {
    drawBanner(ctx, view, RESTART_TITLES[state.restart.kind], clubs[state.restart.side].name, '#2ee8ff');
  }
}
