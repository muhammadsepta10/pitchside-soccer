// Club crests, drawn in code from each Club's crest description { shape, primary, secondary, emblem },
// and the little shirt icons that show a kit. Used by the HUD, the minimap and the menus.

const INK = '#0b1222';

function shieldPath(ctx, x, y, w, h) {
  const top = y - h / 2;
  const left = x - w / 2;
  ctx.beginPath();
  ctx.moveTo(left, top + h * 0.06);
  ctx.quadraticCurveTo(x, top - h * 0.04, left + w, top + h * 0.06);
  ctx.lineTo(left + w, top + h * 0.5);
  ctx.bezierCurveTo(left + w, top + h * 0.78, x + w * 0.18, top + h * 0.9, x, top + h);
  ctx.bezierCurveTo(x - w * 0.18, top + h * 0.9, left, top + h * 0.78, left, top + h * 0.5);
  ctx.closePath();
}

function star(ctx, x, y, outer, inner, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}

/** The Club's emblem centred on (x, y), `e` pixels across, in `colour`. */
function drawEmblem(ctx, emblem, x, y, e, colour) {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const lw = Math.max(1.2, e * 0.09);
  ctx.lineWidth = lw;
  if (emblem === 'anchor') {
    ctx.beginPath();
    ctx.arc(x, y - e * 0.4, e * 0.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - e * 0.3);
    ctx.lineTo(x, y + e * 0.42);
    ctx.moveTo(x - e * 0.22, y - e * 0.16);
    ctx.lineTo(x + e * 0.22, y - e * 0.16);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y + e * 0.04, e * 0.38, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * e * 0.42, y + e * 0.08);
      ctx.lineTo(x + s * e * 0.3, y + e * 0.2);
      ctx.lineTo(x + s * e * 0.44, y + e * 0.24);
      ctx.closePath();
      ctx.fill();
    }
  } else if (emblem === 'cliff') {
    ctx.beginPath();
    ctx.moveTo(x - e * 0.48, y + e * 0.2);
    ctx.lineTo(x - e * 0.2, y - e * 0.32);
    ctx.lineTo(x - e * 0.04, y - e * 0.08);
    ctx.lineTo(x + e * 0.14, y - e * 0.42);
    ctx.lineTo(x + e * 0.48, y + e * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i <= 8; i += 1) {
      const px = x - e * 0.48 + (i * e * 0.96) / 8;
      const py = y + e * 0.36 + (i % 2 === 0 ? 0 : e * 0.07);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (emblem === 'star') {
    star(ctx, x, y - e * 0.02, e * 0.46, e * 0.19, 5);
    ctx.fill();
    star(ctx, x + e * 0.38, y - e * 0.36, e * 0.1, e * 0.03, 4);
    ctx.fill();
  } else if (emblem === 'sun') {
    ctx.beginPath();
    ctx.arc(x, y, e * 0.22, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 12; i += 1) {
      const a = (i * Math.PI) / 6;
      const c = Math.cos(a);
      const s = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(x + c * e * 0.3 - s * e * 0.06, y + s * e * 0.3 + c * e * 0.06);
      ctx.lineTo(x + c * e * 0.48, y + s * e * 0.48);
      ctx.lineTo(x + c * e * 0.3 + s * e * 0.06, y + s * e * 0.3 - c * e * 0.06);
      ctx.closePath();
      ctx.fill();
    }
  } else if (emblem === 'bridge') {
    ctx.beginPath();
    ctx.moveTo(x - e * 0.5, y + e * 0.02);
    ctx.lineTo(x + e * 0.5, y + e * 0.02);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, y + e * 0.36, e * 0.38, e * 0.5, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    for (const s of [-0.24, 0, 0.24]) {
      ctx.beginPath();
      ctx.moveTo(x + s * e, y + e * 0.02);
      ctx.lineTo(x + s * e, y - e * (s === 0 ? 0.12 : 0.04) - Math.cos(s * 4) * e * 0.02);
      ctx.stroke();
    }
    for (const s of [-1, 1]) ctx.fillRect(x + s * e * 0.42 - e * 0.05, y - e * 0.06, e * 0.1, e * 0.44);
  } else if (emblem === 'waves') {
    for (let row = 0; row < 3; row += 1) {
      ctx.beginPath();
      const wy = y - e * 0.26 + row * e * 0.26;
      for (let i = 0; i <= 24; i += 1) {
        const px = x - e * 0.46 + (i * e * 0.92) / 24;
        const py = wy + Math.sin((i / 24) * Math.PI * 4) * e * 0.07;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Draw `club`'s crest centred on (x, y), `size` pixels tall. */
export function drawCrest(ctx, club, x, y, size) {
  const { shape, primary, secondary, emblem } = club.crest;
  const detailed = size >= 48;
  ctx.save();
  ctx.lineJoin = 'round';
  if (shape === 'shield') {
    const w = size * 0.84;
    shieldPath(ctx, x, y, w, size);
    ctx.fillStyle = INK;
    ctx.fill();
    shieldPath(ctx, x, y, w * 0.9, size * 0.9);
    ctx.fillStyle = secondary;
    ctx.fill();
    shieldPath(ctx, x, y + size * 0.005, w * 0.8, size * 0.8);
    ctx.fillStyle = primary;
    ctx.fill();
    if (detailed) {
      // A band across the top with the Club's short name.
      ctx.save();
      shieldPath(ctx, x, y + size * 0.005, w * 0.8, size * 0.8);
      ctx.clip();
      ctx.fillStyle = secondary;
      ctx.fillRect(x - w / 2, y - size * 0.42, w, size * 0.2);
      ctx.fillStyle = primary;
      ctx.font = `900 ${Math.round(size * 0.13)}px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(club.shortName, x, y - size * 0.31);
      ctx.restore();
    }
    drawEmblem(ctx, emblem, x, y + size * (detailed ? 0.08 : 0.02), size * (detailed ? 0.46 : 0.52), secondary);
  } else {
    const r = size / 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = secondary;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r * (detailed ? 0.66 : 0.78), 0, Math.PI * 2);
    ctx.fillStyle = primary;
    ctx.fill();
    if (detailed) {
      // The ring carries the short name on top and the year of founding below.
      ctx.fillStyle = primary;
      ctx.font = `900 ${Math.round(size * 0.1)}px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ringText(ctx, club.shortName.split('').join(' '), x, y, r * 0.78, -Math.PI / 2);
      ringText(ctx, String(club.founded), x, y, r * 0.78, Math.PI / 2);
      for (const s of [-1, 1]) {
        star(ctx, x + s * r * 0.78, y, size * 0.035, size * 0.014, 5);
        ctx.fill();
      }
    }
    drawEmblem(ctx, emblem, x, y, size * (detailed ? 0.44 : 0.5), secondary);
  }
  ctx.restore();
}

/** Text set along a circle of radius r around (x, y), centred on angle `at`. */
function ringText(ctx, value, x, y, r, at) {
  const bottom = Math.sin(at) > 0;
  const step = (ctx.measureText('M').width * 0.92) / r;
  const start = at - (bottom ? -1 : 1) * (step * (value.length - 1)) / 2;
  for (let i = 0; i < value.length; i += 1) {
    const a = start + (bottom ? -1 : 1) * i * step;
    ctx.save();
    ctx.translate(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.rotate(a + (bottom ? -Math.PI / 2 : Math.PI / 2));
    ctx.fillText(value[i], 0, 0);
    ctx.restore();
  }
}

/** A shirt icon in `kit` colours, centred on (x, y), `size` pixels wide. */
export function drawShirt(ctx, kit, x, y, size) {
  const s = size / 2;
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.36, y - s * 0.8);
    ctx.lineTo(x - s * 0.95, y - s * 0.5);
    ctx.lineTo(x - s * 0.78, y - s * 0.05);
    ctx.lineTo(x - s * 0.56, y - s * 0.14);
    ctx.lineTo(x - s * 0.56, y + s * 0.85);
    ctx.lineTo(x + s * 0.56, y + s * 0.85);
    ctx.lineTo(x + s * 0.56, y - s * 0.14);
    ctx.lineTo(x + s * 0.78, y - s * 0.05);
    ctx.lineTo(x + s * 0.95, y - s * 0.5);
    ctx.lineTo(x + s * 0.36, y - s * 0.8);
    ctx.quadraticCurveTo(x, y - s * 0.48, x - s * 0.36, y - s * 0.8);
    ctx.closePath();
  };
  ctx.save();
  body();
  ctx.fillStyle = kit.shirt;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = kit.sleeves;
  ctx.fillRect(x - s, y - s, s * 0.44, s * 2);
  ctx.fillRect(x + s * 0.56, y - s, s * 0.44, s * 2);
  ctx.fillStyle = kit.number;
  ctx.font = `900 ${Math.round(size * 0.36)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('10', x, y + s * 0.2);
  ctx.restore();
  body();
  ctx.lineWidth = Math.max(1, size * 0.04);
  ctx.strokeStyle = INK;
  ctx.stroke();
}
