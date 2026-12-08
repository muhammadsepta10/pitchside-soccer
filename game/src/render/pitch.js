// The pitch: mown stripes, every marking, and the two goals with their nets.
import { PITCH } from '../sim/pitch.js';

const STRIPES = 18;
const GRASS_LIGHT = '#3f9a45';
const GRASS_DARK = '#358a3c';
const LINE = 'rgba(255,255,255,0.92)';
const LINE_WIDTH_M = 0.14;

function polygon(ctx, view, points) {
  ctx.beginPath();
  points.forEach(([x, y, z = 0], i) => {
    const p = view.project(x, y, z);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
}

function rectOnGround(ctx, view, x0, y0, x1, y1) {
  polygon(ctx, view, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  ctx.closePath();
}

function arcPoints(cx, cy, r, from, to, steps = 48) {
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = from + ((to - from) * i) / steps;
    points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return points;
}

function line(ctx, view, points) {
  polygon(ctx, view, points);
  ctx.stroke();
}

function spot(ctx, view, x, y) {
  const p = view.project(x, y, 0);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, Math.max(1.5, p.scale * 0.22), Math.max(1, p.scale * 0.12), 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Grass with stripes and all the markings. */
export function drawPitch(ctx, view) {
  const L = PITCH.length;
  const W = PITCH.width;
  const stripe = (L + 10) / STRIPES;
  for (let i = 0; i < STRIPES; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? GRASS_LIGHT : GRASS_DARK;
    rectOnGround(ctx, view, -5 + i * stripe, -3, -5 + (i + 1) * stripe + 0.05, W + 3);
    ctx.fill();
  }

  const mid = view.project(L / 2, W / 2, 0);
  ctx.strokeStyle = LINE;
  ctx.fillStyle = LINE;
  ctx.lineWidth = Math.max(1.2, mid.scale * LINE_WIDTH_M);
  ctx.lineJoin = 'round';

  rectOnGround(ctx, view, 0, 0, L, W);
  ctx.stroke();
  line(ctx, view, [[L / 2, 0], [L / 2, W]]);
  polygon(ctx, view, arcPoints(L / 2, W / 2, PITCH.centreCircleRadius, 0, Math.PI * 2, 72));
  ctx.stroke();
  spot(ctx, view, L / 2, W / 2);

  for (const end of [0, 1]) {
    const dir = end === 0 ? 1 : -1;
    const gx = end === 0 ? 0 : L;
    const pa = PITCH.penaltyAreaWidth / 2;
    const ga = PITCH.goalAreaWidth / 2;
    line(ctx, view, [[gx, W / 2 - pa], [gx + dir * PITCH.penaltyAreaDepth, W / 2 - pa], [gx + dir * PITCH.penaltyAreaDepth, W / 2 + pa], [gx, W / 2 + pa]]);
    line(ctx, view, [[gx, W / 2 - ga], [gx + dir * PITCH.goalAreaDepth, W / 2 - ga], [gx + dir * PITCH.goalAreaDepth, W / 2 + ga], [gx, W / 2 + ga]]);
    const sx = gx + dir * PITCH.penaltySpot;
    spot(ctx, view, sx, W / 2);
    // Penalty arc: the part of the circle round the spot outside the area.
    const edge = Math.acos((PITCH.penaltyAreaDepth - PITCH.penaltySpot) / PITCH.penaltyArcRadius);
    const facing = end === 0 ? 0 : Math.PI;
    line(ctx, view, arcPoints(sx, W / 2, PITCH.penaltyArcRadius, facing - edge, facing + edge, 24));
  }
  const r = PITCH.cornerArcRadius;
  line(ctx, view, arcPoints(0, 0, r, 0, Math.PI / 2, 8));
  line(ctx, view, arcPoints(L, 0, r, Math.PI / 2, Math.PI, 8));
  line(ctx, view, arcPoints(0, W, r, -Math.PI / 2, 0, 8));
  line(ctx, view, arcPoints(L, W, r, Math.PI, Math.PI * 1.5, 8));
}

/** One goal (end 0 = left, 1 = right): net mesh behind the frame, then the white posts and bar. */
export function drawGoal(ctx, view, end) {
  const gx = end === 0 ? 0 : PITCH.length;
  const back = gx + (end === 0 ? -PITCH.goalDepth : PITCH.goalDepth);
  const y0 = PITCH.width / 2 - PITCH.goalWidth / 2;
  const y1 = PITCH.width / 2 + PITCH.goalWidth / 2;
  const h = PITCH.goalHeight;
  const backH = h * 0.8;
  const scale = view.project(gx, PITCH.width / 2, 0).scale;

  // Net panels: back, two sides, roof.
  ctx.fillStyle = 'rgba(235,240,245,0.10)';
  polygon(ctx, view, [[back, y0, 0], [back, y1, 0], [back, y1, backH], [back, y0, backH]]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,244,248,0.45)';
  ctx.lineWidth = Math.max(0.6, scale * 0.03);
  const meshY = 12;
  for (let i = 0; i <= meshY; i += 1) {
    const y = y0 + ((y1 - y0) * i) / meshY;
    line(ctx, view, [[back, y, 0], [back, y, backH], [gx, y, h]]);
  }
  for (let k = 0; k <= 5; k += 1) {
    const t = k / 5;
    line(ctx, view, [[back, y0, backH * t], [back, y1, backH * t]]);
  }
  for (const y of [y0, y1]) {
    for (let k = 0; k <= 4; k += 1) {
      const t = k / 4;
      const x = gx + (back - gx) * t;
      line(ctx, view, [[x, y, 0], [x, y, h + (backH - h) * t]]);
    }
    for (let k = 1; k <= 4; k += 1) {
      const t = k / 4;
      line(ctx, view, [[gx, y, h * t], [back, y, backH * t]]);
    }
  }
  for (let k = 1; k < 4; k += 1) {
    const x = gx + ((back - gx) * k) / 4;
    const z = h + (backH - h) * (k / 4);
    line(ctx, view, [[x, y0, z], [x, y1, z]]);
  }

  // Frame.
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, scale * 0.14);
  line(ctx, view, [[gx, y0, 0], [gx, y0, h], [gx, y1, h], [gx, y1, 0]]);
  ctx.lineCap = 'butt';
}
