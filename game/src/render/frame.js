// One rendered frame of a Match: stadium, pitch, goals, players and ball in depth order, then the
// HUD and any message for the current phase.
import { drawStadium, drawBoards } from './stadium.js';
import { drawPitch, drawGoal } from './pitch.js';
import { drawPlayer, drawPlayerShadows, drawControlMarker, HUMAN_MARKER_COLOURS } from './players.js';
import { drawBall, drawBallShadow } from './ball.js';
import { drawScoreboard, drawControlsHint, drawBanner, drawFullTime, drawPlayerGauges } from './hud.js';

const RESTART_TITLES = { 'throw-in': 'THROW-IN', corner: 'CORNER', 'goal-kick': 'GOAL KICK' };

/** How a goal's scorer is named on screen. */
export function scorerLabel(state, clubs, goal) {
  const scorer = state.players[goal.scorerId];
  if (!scorer) return clubs[goal.side].shortName;
  const own = scorer.side !== goal.side ? ' (og)' : '';
  return `#${scorer.number} ${clubs[scorer.side].shortName}${own}`;
}

/**
 * Draw `state` (the Match's readable state) through `view`. `clubs` = [home, away] Club data,
 * `time` = seconds for animation, `options.hint` shows the controls hint.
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
  state.controlled.forEach((id, i) => {
    if (id === null) return;
    const p = state.players[id];
    const foot = view.project(p.x, p.y, 0);
    drawControlMarker(ctx, foot, i, time);
    drawPlayerGauges(ctx, view, foot, p.stamina, state.humans?.[i]?.charge ?? 0, HUMAN_MARKER_COLOURS[i]);
  });

  drawScoreboard(ctx, view, state, clubs);
  if (options.hint) drawControlsHint(ctx, view);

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
  } else if (state.phase === 'halftime') {
    drawBanner(ctx, view, 'HALF TIME', `${clubs[0].name} ${state.score[0]} - ${state.score[1]} ${clubs[1].name}`, '#2bd46b');
  } else if (state.phase === 'fulltime') {
    drawFullTime(ctx, view, state, clubs, (goal) => scorerLabel(state, clubs, goal));
  }
}
