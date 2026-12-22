// Caldera Crown GP — every sprite is drawn in code: shaded karts with
// drivers, roadside dressing for four islands, crowds, banners, item glyphs.
// No images, no emoji: shapes, gradients and ink outlines only.

export function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((n & 255) * factor));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------- the kart
// Rear three-quarter kart with a driver, drawn around (x, y) = ground centre.
// `w` is the kart width in pixels; everything scales from it. Options carry
// steering lean, drift angle, boost flames, crown, shield, star glow, spin.
export function drawKart(ctx, x, y, w, racer, options) {
  const o = options || {};
  const h = w * 0.78;
  ctx.save();
  ctx.translate(x, y);
  if (o.spin) ctx.rotate(Math.sin(o.spin * 9) * 0.5);
  else if (o.lean) ctx.rotate(o.lean * 0.10);
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;

  // ground shadow
  ellipse(ctx, 0, -h * 0.015, w * 0.56, h * 0.075, 'rgba(20,16,30,0.35)');

  // boost flames behind the exhausts
  if (o.boost) {
    const flicker = 0.8 + 0.35 * Math.sin((o.time || 0) * 40 + x);
    for (const side of [-1, 1]) {
      const fx = side * w * 0.20;
      const fy = -h * 0.16;
      const flame = ctx.createLinearGradient(fx, fy, fx, fy + h * 0.34 * flicker);
      flame.addColorStop(0, '#fff6c9');
      flame.addColorStop(0.4, '#ffb400');
      flame.addColorStop(1, 'rgba(255,75,46,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.055, fy);
      ctx.lineTo(fx + w * 0.055, fy);
      ctx.lineTo(fx + (o.lean || 0) * w * 0.05, fy + h * 0.36 * flicker);
      ctx.closePath();
      ctx.fill();
    }
  }

  // rear wheels: fat tyres, shaded rims, hub caps
  for (const side of [-1, 1]) {
    const wx = side * w * 0.42;
    const wy = -h * 0.21;
    const ww = w * 0.24;
    const wh = h * 0.44;
    const tyre = ctx.createLinearGradient(wx - ww / 2, wy, wx + ww / 2, wy);
    tyre.addColorStop(0, '#17171f');
    tyre.addColorStop(0.45, '#3c3c48');
    tyre.addColorStop(1, '#101016');
    ctx.fillStyle = tyre;
    roundRectPath(ctx, wx - ww / 2, wy - wh / 2, ww, wh, ww * 0.34);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    roundRectPath(ctx, wx - ww * 0.30, wy - wh * 0.42, ww * 0.22, wh * 0.84, ww * 0.1);
    ctx.fill();
    ellipse(ctx, wx, wy, ww * 0.30, wh * 0.26, '#c8ccd6');
    ellipse(ctx, wx, wy, ww * 0.16, wh * 0.14, shade(racer.kart, 0.9));
    ellipse(ctx, wx, wy, ww * 0.06, wh * 0.05, '#2a2a33');
  }

  // chassis tub with a shaded top deck
  const tub = ctx.createLinearGradient(0, -h * 0.52, 0, -h * 0.08);
  tub.addColorStop(0, shade(racer.kart, 1.25));
  tub.addColorStop(0.55, racer.kart);
  tub.addColorStop(1, shade(racer.kart, 0.62));
  ctx.fillStyle = tub;
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, -h * 0.10);
  ctx.lineTo(-w * 0.40, -h * 0.34);
  ctx.quadraticCurveTo(-w * 0.40, -h * 0.50, -w * 0.22, -h * 0.52);
  ctx.lineTo(w * 0.22, -h * 0.52);
  ctx.quadraticCurveTo(w * 0.40, -h * 0.50, w * 0.40, -h * 0.34);
  ctx.lineTo(w * 0.34, -h * 0.10);
  ctx.quadraticCurveTo(0, -h * 0.02, -w * 0.34, -h * 0.10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,30,0.45)';
  ctx.lineWidth = Math.max(1, w * 0.012);
  ctx.stroke();

  // side pods and a racing stripe down the deck
  for (const side of [-1, 1]) {
    ctx.fillStyle = shade(racer.kart, 0.78);
    roundRectPath(ctx, side * w * 0.30 - w * 0.07, -h * 0.36, w * 0.14, h * 0.20, w * 0.04);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.055, -h * 0.52);
  ctx.lineTo(w * 0.055, -h * 0.52);
  ctx.lineTo(w * 0.085, -h * 0.14);
  ctx.lineTo(-w * 0.085, -h * 0.14);
  ctx.closePath();
  ctx.fill();

  // exhaust pipes
  for (const side of [-1, 1]) {
    const ex = side * w * 0.20;
    ctx.fillStyle = '#9aa2b1';
    roundRectPath(ctx, ex - w * 0.045, -h * 0.24, w * 0.09, h * 0.10, w * 0.03);
    ctx.fill();
    ellipse(ctx, ex, -h * 0.145, w * 0.034, h * 0.026, '#23232c');
  }

  // spoiler on two struts, with end plates
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#2a2a33';
    ctx.fillRect(side * w * 0.22 - w * 0.016, -h * 0.60, w * 0.032, h * 0.16);
  }
  const wing = ctx.createLinearGradient(0, -h * 0.68, 0, -h * 0.57);
  wing.addColorStop(0, shade(racer.kart, 1.3));
  wing.addColorStop(1, shade(racer.kart, 0.7));
  ctx.fillStyle = wing;
  roundRectPath(ctx, -w * 0.39, -h * 0.675, w * 0.78, h * 0.095, h * 0.04);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,30,0.4)';
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.fillStyle = shade(racer.kart, 0.85);
    roundRectPath(ctx, side * w * 0.39 - w * 0.026, -h * 0.72, w * 0.052, h * 0.17, w * 0.02);
    ctx.fill();
  }

  // seat back behind the driver
  ctx.fillStyle = '#2e2438';
  roundRectPath(ctx, -w * 0.20, -h * 0.72, w * 0.40, h * 0.34, w * 0.09);
  ctx.fill();
  ctx.fillStyle = shade(racer.suit, 0.75);
  roundRectPath(ctx, -w * 0.16, -h * 0.69, w * 0.32, h * 0.10, w * 0.05);
  ctx.fill();

  // driver torso in racing suit, shoulders and arms to the wheel
  const suitGrad = ctx.createLinearGradient(0, -h * 0.86, 0, -h * 0.48);
  suitGrad.addColorStop(0, shade(racer.suit, 1.3));
  suitGrad.addColorStop(1, shade(racer.suit, 0.7));
  ctx.fillStyle = suitGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.16, -h * 0.46);
  ctx.quadraticCurveTo(-w * 0.185, -h * 0.78, -w * 0.09, -h * 0.85);
  ctx.lineTo(w * 0.09, -h * 0.85);
  ctx.quadraticCurveTo(w * 0.185, -h * 0.78, w * 0.16, -h * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,30,0.4)';
  ctx.lineWidth = Math.max(1, w * 0.01);
  ctx.stroke();
  // shoulder pads in kart colour, chest stripe, belt and back number roundel
  for (const side of [-1, 1]) {
    ellipse(ctx, side * w * 0.155, -h * 0.80, w * 0.075, h * 0.062, racer.kart);
    ellipse(ctx, side * w * 0.145, -h * 0.82, w * 0.04, h * 0.032, shade(racer.kart, 1.3));
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-w * 0.028, -h * 0.85, w * 0.056, h * 0.30);
  ctx.fillStyle = '#2a2438';
  ctx.fillRect(-w * 0.165, -h * 0.545, w * 0.33, h * 0.045);
  ellipse(ctx, 0, -h * 0.68, w * 0.085, h * 0.075, '#ffffff');
  ellipse(ctx, 0, -h * 0.68, w * 0.062, h * 0.054, racer.kart);
  drawSparkle(ctx, 0, -h * 0.68, w * 0.038, '#ffffff');
  for (const side of [-1, 1]) {
    ctx.strokeStyle = shade(racer.suit, 1.12);
    ctx.lineWidth = w * 0.082;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(side * w * 0.165, -h * 0.79);
    ctx.quadraticCurveTo(side * w * 0.315, -h * 0.67, side * w * 0.215, -h * 0.555);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20,16,30,0.35)';
    ctx.lineWidth = Math.max(1, w * 0.012);
    ctx.beginPath();
    ctx.moveTo(side * w * 0.20, -h * 0.75);
    ctx.quadraticCurveTo(side * w * 0.30, -h * 0.66, side * w * 0.23, -h * 0.58);
    ctx.stroke();
    ellipse(ctx, side * w * 0.215, -h * 0.55, w * 0.052, h * 0.047, '#f2c79b');
  }

  // helmet: glossy dome, stripe, visor hint at the sides
  const hy = -h * 0.965;
  const hr = w * 0.155;
  const helm = ctx.createRadialGradient(-hr * 0.4, hy - hr * 0.5, hr * 0.2, 0, hy, hr * 1.25);
  helm.addColorStop(0, '#ffffff');
  helm.addColorStop(0.35, racer.helmet);
  helm.addColorStop(1, shade(racer.kart, 0.75));
  ctx.fillStyle = helm;
  ctx.beginPath();
  ctx.arc(0, hy, hr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,30,0.35)';
  ctx.lineWidth = Math.max(1, w * 0.01);
  ctx.stroke();
  // centre stripe following the dome, clipped to the helmet circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, hy, hr, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = racer.kart;
  ctx.fillRect(-hr * 0.30, hy - hr * 1.05, hr * 0.60, hr * 1.5);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-hr * 0.09, hy - hr * 1.05, hr * 0.18, hr * 1.5);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ellipse(ctx, -hr * 0.42, hy - hr * 0.48, hr * 0.30, hr * 0.16, 'rgba(255,255,255,0.75)');
  ctx.fillStyle = shade(racer.kart, 0.8);
  roundRectPath(ctx, -hr * 0.95, hy + hr * 0.52, hr * 1.9, hr * 0.34, hr * 0.16);
  ctx.fill();

  // the Ember Crown, worn by whoever leads the race
  if (o.crown) drawEmberCrown(ctx, 0, hy - hr * 0.92, w * 0.30, o.time || 0, o.crownHeat || 0);

  // obsidian shield bubble / salt-star aura
  if (o.shield) {
    ctx.strokeStyle = 'rgba(140,220,255,0.85)';
    ctx.lineWidth = Math.max(1.5, w * 0.02);
    ctx.fillStyle = 'rgba(120,200,255,0.13)';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.48, w * 0.58, h * 0.56, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  if (o.star) {
    const pulse = 0.55 + 0.25 * Math.sin((o.time || 0) * 10);
    ctx.strokeStyle = 'rgba(255,230,140,' + pulse + ')';
    ctx.lineWidth = Math.max(2, w * 0.03);
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.48, w * 0.60, h * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (o.time || 0) * 3 + i * Math.PI / 3;
      drawSparkle(ctx, Math.cos(a) * w * 0.58, -h * 0.48 + Math.sin(a) * h * 0.52, w * 0.05, '#ffe98c');
    }
  }
  ctx.restore();
}

// Golden crown with ember gems; glows hotter as crown heat climbs.
export function drawEmberCrown(ctx, x, y, w, time, heat) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 3) * w * 0.03);
  const glow = ctx.createRadialGradient(0, 0, w * 0.1, 0, 0, w * 0.95);
  glow.addColorStop(0, 'rgba(255,' + Math.round(190 - heat) + ',60,' + (0.35 + heat / 220) + ')');
  glow.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, w * 0.95, 0, Math.PI * 2); ctx.fill();
  const gold = ctx.createLinearGradient(0, -w * 0.5, 0, w * 0.25);
  gold.addColorStop(0, '#ffe98c');
  gold.addColorStop(0.6, '#ffb400');
  gold.addColorStop(1, '#c97e00');
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, w * 0.22);
  ctx.lineTo(-w * 0.5, -w * 0.30);
  ctx.lineTo(-w * 0.25, -w * 0.02);
  ctx.lineTo(0, -w * 0.52);
  ctx.lineTo(w * 0.25, -w * 0.02);
  ctx.lineTo(w * 0.5, -w * 0.30);
  ctx.lineTo(w * 0.5, w * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,0,0.7)';
  ctx.lineWidth = Math.max(1, w * 0.03);
  ctx.stroke();
  for (const [gx, gy] of [[-0.5, -0.38], [0, -0.62], [0.5, -0.38]]) {
    ellipse(ctx, gx * w, gy * w, w * 0.075, w * 0.075, '#ff4b2e');
    ellipse(ctx, gx * w - w * 0.02, gy * w - w * 0.02, w * 0.028, w * 0.028, '#ffd9c9');
  }
  ellipse(ctx, 0, w * 0.08, w * 0.10, w * 0.10, '#e33f2e');
  ellipse(ctx, -w * 0.30, w * 0.08, w * 0.06, w * 0.06, '#37c8d9');
  ellipse(ctx, w * 0.30, w * 0.08, w * 0.06, w * 0.06, '#37c8d9');
  ctx.restore();
}

export function drawSparkle(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

// ---------------------------------------------------------------- item glyphs
export function drawItemGlyph(ctx, glyph, x, y, s, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = Math.max(1.5, s * 0.09);
  if (glyph === 'pepper') {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.35);
    ctx.quadraticCurveTo(s * 0.55, -s * 0.1, s * 0.30, s * 0.45);
    ctx.quadraticCurveTo(s * 0.1, s * 0.62, -s * 0.18, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.42, s * 0.05, -s * 0.1, -s * 0.35);
    ctx.fill();
    ctx.strokeStyle = '#2e7d4f';
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.35);
    ctx.quadraticCurveTo(s * 0.05, -s * 0.62, s * 0.34, -s * 0.58);
    ctx.stroke();
    ellipse(ctx, -s * 0.08, s * 0.05, s * 0.09, s * 0.2, 'rgba(255,255,255,0.55)');
  } else if (glyph === 'shell') {
    ellipse(ctx, 0, 0, s * 0.42, s * 0.46, colour);
    ellipse(ctx, -s * 0.14, -s * 0.16, s * 0.07, s * 0.07, '#4a2f14');
    ellipse(ctx, s * 0.14, -s * 0.16, s * 0.07, s * 0.07, '#4a2f14');
    ellipse(ctx, 0, s * 0.08, s * 0.07, s * 0.07, '#4a2f14');
    ctx.strokeStyle = 'rgba(74,47,20,0.6)';
    ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.34, 0.3, Math.PI - 0.3); ctx.stroke();
  } else if (glyph === 'net') {
    ctx.strokeStyle = colour;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * s * 0.2, -s * 0.45); ctx.lineTo(i * s * 0.2, s * 0.45); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.45, i * s * 0.2); ctx.lineTo(s * 0.45, i * s * 0.2); ctx.stroke();
    }
    ctx.strokeRect(-s * 0.45, -s * 0.45, s * 0.9, s * 0.9);
  } else if (glyph === 'drum') {
    ctx.fillStyle = colour;
    roundRectPath(ctx, -s * 0.42, -s * 0.3, s * 0.84, s * 0.66, s * 0.08);
    ctx.fill();
    ellipse(ctx, 0, -s * 0.3, s * 0.42, s * 0.14, '#f4f1e6');
    ctx.strokeStyle = '#f4f1e6';
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, -s * 0.1); ctx.lineTo(0, s * 0.18); ctx.lineTo(s * 0.42, -s * 0.1);
    ctx.moveTo(-s * 0.42, s * 0.3); ctx.lineTo(0, s * 0.02); ctx.lineTo(s * 0.42, s * 0.3);
    ctx.stroke();
    ctx.strokeStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, -s * 0.62); ctx.lineTo(-s * 0.12, -s * 0.34);
    ctx.moveTo(s * 0.5, -s * 0.62); ctx.lineTo(s * 0.12, -s * 0.34);
    ctx.stroke();
  } else if (glyph === 'shield') {
    const grad = ctx.createLinearGradient(0, -s * 0.5, 0, s * 0.55);
    grad.addColorStop(0, '#6e7686'); grad.addColorStop(1, colour);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.52);
    ctx.lineTo(s * 0.42, -s * 0.34);
    ctx.quadraticCurveTo(s * 0.42, s * 0.2, 0, s * 0.55);
    ctx.quadraticCurveTo(-s * 0.42, s * 0.2, -s * 0.42, -s * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#cfd8e3'; ctx.stroke();
    drawSparkle(ctx, -s * 0.12, -s * 0.14, s * 0.16, 'rgba(255,255,255,0.8)');
  } else if (glyph === 'star') {
    ctx.fillStyle = colour;
    ctx.strokeStyle = '#c9a227';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? s * 0.52 : s * 0.24;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ellipse(ctx, -s * 0.1, -s * 0.08, s * 0.05, s * 0.08, '#4a3a10');
    ellipse(ctx, s * 0.12, -s * 0.08, s * 0.05, s * 0.08, '#4a3a10');
  } else if (glyph === 'wave') {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(-s * 0.52, s * 0.42);
    ctx.quadraticCurveTo(-s * 0.55, -s * 0.3, s * 0.05, -s * 0.48);
    ctx.quadraticCurveTo(s * 0.52, -s * 0.52, s * 0.44, -s * 0.05);
    ctx.quadraticCurveTo(s * 0.2, -s * 0.28, s * 0.02, -s * 0.05);
    ctx.quadraticCurveTo(-s * 0.1, s * 0.2, s * 0.52, s * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [fx, fy] of [[0.3, -0.42], [0.05, -0.5], [-0.25, -0.32]]) {
      ellipse(ctx, fx * s, fy * s, s * 0.1, s * 0.07, 'rgba(255,255,255,0.85)');
    }
  } else if (glyph === 'magnet') {
    ctx.lineWidth = s * 0.26;
    ctx.strokeStyle = colour;
    ctx.beginPath(); ctx.arc(0, -s * 0.05, s * 0.32, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#e33f2e';
    ctx.beginPath();
    ctx.moveTo(-s * 0.32, -s * 0.05); ctx.lineTo(-s * 0.32, s * 0.4);
    ctx.moveTo(s * 0.32, -s * 0.05); ctx.lineTo(s * 0.32, s * 0.4);
    ctx.stroke();
    ctx.fillStyle = '#f4f1e6';
    ctx.fillRect(-s * 0.45, s * 0.28, s * 0.26, s * 0.16);
    ctx.fillRect(s * 0.19, s * 0.28, s * 0.26, s * 0.16);
  }
  ctx.restore();
}

// A floating item box: translucent cube with a spinning glyph inside.
export function drawItemBox(ctx, x, y, size, time, seed) {
  const bob = Math.sin(time * 2.4 + seed * 7) * size * 0.08;
  ctx.save();
  ctx.translate(x, y + bob);
  const grad = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(140,230,255,0.85)');
  grad.addColorStop(0.5, 'rgba(80,180,255,0.55)');
  grad.addColorStop(1, 'rgba(255,180,220,0.7)');
  ctx.fillStyle = grad;
  roundRectPath(ctx, -size / 2, -size / 2, size, size, size * 0.16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(-size / 2, -size * 0.18); ctx.lineTo(size / 2, -size * 0.18);
  ctx.moveTo(-size * 0.18, -size / 2); ctx.lineTo(-size * 0.18, size / 2);
  ctx.stroke();
  const glyphs = [['pepper', '#d92e14'], ['shell', '#6e451c'], ['star', '#e8b400'], ['wave', '#0d7d99']];
  const [glyph, glyphColour] = glyphs[Math.floor(time * 2 + seed * 4) % glyphs.length];
  drawItemGlyph(ctx, glyph, 0, 0, size * 0.62, glyphColour);
  drawSparkle(ctx, size * 0.42, -size * 0.42, size * 0.14, '#ffffff');
  ctx.restore();
}

// Shell coin: a golden spiral shell that spins as you approach.
export function drawShellCoin(ctx, x, y, size, time, seed) {
  const squash = Math.abs(Math.cos(time * 3 + seed * 5)) * 0.75 + 0.25;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(squash, 1);
  const grad = ctx.createRadialGradient(-size * 0.15, -size * 0.2, size * 0.05, 0, 0, size * 0.55);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.6, '#ffb400');
  grad.addColorStop(1, '#c97e00');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(140,85,0,0.8)';
  ctx.lineWidth = Math.max(1, size * 0.05);
  ctx.stroke();
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 4.4; a += 0.35) {
    const r = size * 0.05 + a * size * 0.028;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- roadside
// One roadside prop, base at (x, y), `s` = pixel height. Types cover the
// four islands; `seed` varies colours so rows never look stamped.
export function drawRoadsideProp(ctx, type, x, y, s, seed, time, palette) {
  ctx.save();
  ctx.translate(x, y);
  const rnd = (n) => {
    const v = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  if (type === 'palm') {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = s * 0.07;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 0.10, -s * 0.55, s * 0.22, -s * 0.92);
    ctx.stroke();
    ctx.strokeStyle = '#2e9e5b';
    ctx.lineWidth = s * 0.045;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.08 + i * 0.14);
      ctx.beginPath();
      ctx.moveTo(s * 0.22, -s * 0.92);
      ctx.quadraticCurveTo(
        s * 0.22 + Math.cos(a) * s * 0.34, -s * 0.92 + Math.sin(a) * s * 0.30 - s * 0.10,
        s * 0.22 + Math.cos(a) * s * 0.52, -s * 0.92 + Math.sin(a) * s * 0.34 + s * 0.16);
      ctx.stroke();
    }
    ellipse(ctx, s * 0.17, -s * 0.86, s * 0.055, s * 0.055, '#6e451c');
    ellipse(ctx, s * 0.28, -s * 0.84, s * 0.05, s * 0.05, '#8a5a2b');
  } else if (type === 'pine') {
    ctx.fillStyle = '#5c3a1e';
    ctx.fillRect(-s * 0.035, -s * 0.22, s * 0.07, s * 0.22);
    for (let i = 0; i < 3; i++) {
      const wTier = s * (0.62 - i * 0.16);
      const yTier = -s * (0.18 + i * 0.26);
      const grad = ctx.createLinearGradient(0, yTier - s * 0.34, 0, yTier);
      grad.addColorStop(0, shade('#2e7d4f', 1.15));
      grad.addColorStop(1, '#1d5233');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-wTier / 2, yTier);
      ctx.lineTo(0, yTier - s * 0.38);
      ctx.lineTo(wTier / 2, yTier);
      ctx.closePath();
      ctx.fill();
    }
  } else if (type === 'mangrove') {
    ctx.strokeStyle = '#4a3520';
    ctx.lineWidth = s * 0.05;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.16, 0);
      ctx.quadraticCurveTo(i * s * 0.07, -s * 0.3, 0, -s * 0.52);
      ctx.stroke();
    }
    ctx.fillStyle = '#5c3a1e';
    ctx.fillRect(-s * 0.04, -s * 0.78, s * 0.08, s * 0.3);
    for (const [cx, cy, cr] of [[-0.30, -0.78, 0.24], [0.28, -0.80, 0.26], [-0.12, -0.94, 0.27],
                                 [0.16, -0.97, 0.25], [0, -0.82, 0.28], [-0.34, -0.62, 0.18], [0.36, -0.64, 0.19]]) {
      const grad = ctx.createRadialGradient(cx * s - cr * s * 0.3, cy * s - cr * s * 0.3, cr * s * 0.2, cx * s, cy * s, cr * s);
      grad.addColorStop(0, '#57b877');
      grad.addColorStop(1, '#205c36');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx * s, cy * s, cr * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(32,92,54,0.75)';
    ctx.lineWidth = Math.max(1, s * 0.02);
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.11, -s * 0.66);
      ctx.quadraticCurveTo(i * s * 0.13, -s * 0.5, i * s * 0.10, -s * 0.38);
      ctx.stroke();
    }
  } else if (type === 'rock' || type === 'root') {
    const base = type === 'rock' ? '#7d7468' : '#5c4630';
    ctx.fillStyle = shade(base, 0.8);
    ctx.beginPath();
    ctx.moveTo(-s * 0.34, 0);
    ctx.lineTo(-s * 0.22, -s * 0.42);
    ctx.lineTo(s * 0.05, -s * 0.62);
    ctx.lineTo(s * 0.30, -s * 0.36);
    ctx.lineTo(s * 0.36, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(base, 1.2);
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, -s * 0.42);
    ctx.lineTo(s * 0.05, -s * 0.62);
    ctx.lineTo(s * 0.12, -s * 0.30);
    ctx.lineTo(-s * 0.08, -s * 0.24);
    ctx.closePath(); ctx.fill();
  } else if (type === 'crystal') {
    for (const [ox, hh, lean] of [[-0.16, 0.55, -0.2], [0.02, 0.85, 0.05], [0.2, 0.62, 0.25]]) {
      const grad = ctx.createLinearGradient(ox * s, -hh * s, ox * s, 0);
      grad.addColorStop(0, '#eafcff');
      grad.addColorStop(1, '#7ec8e8');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ox * s - s * 0.09, 0);
      ctx.lineTo(ox * s + lean * s * 0.3, -hh * s);
      ctx.lineTo(ox * s + s * 0.09, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90,160,200,0.7)';
      ctx.lineWidth = Math.max(1, s * 0.015);
      ctx.stroke();
    }
  } else if (type === 'cactus') {
    ctx.fillStyle = '#3f9e5f';
    roundRectPath(ctx, -s * 0.09, -s * 0.85, s * 0.18, s * 0.85, s * 0.09); ctx.fill();
    roundRectPath(ctx, -s * 0.34, -s * 0.62, s * 0.13, s * 0.34, s * 0.06); ctx.fill();
    roundRectPath(ctx, s * 0.21, -s * 0.72, s * 0.13, s * 0.42, s * 0.06); ctx.fill();
    ctx.fillRect(-s * 0.34, -s * 0.40, s * 0.26, s * 0.12);
    ctx.fillRect(s * 0.08, -s * 0.42, s * 0.26, s * 0.12);
    ellipse(ctx, 0, -s * 0.88, s * 0.06, s * 0.05, '#ff5d8f');
  } else if (type === 'vent') {
    // lava vent: cracked cone, glowing mouth, drifting embers
    ctx.fillStyle = '#4a3428';
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, 0); ctx.lineTo(-s * 0.14, -s * 0.5);
    ctx.lineTo(s * 0.14, -s * 0.5); ctx.lineTo(s * 0.42, 0);
    ctx.closePath(); ctx.fill();
    const erupt = 0.5 + 0.5 * Math.sin(time * 1.7 + seed * 9);
    ellipse(ctx, 0, -s * 0.5, s * 0.15, s * 0.045, '#ff7a2e');
    ellipse(ctx, 0, -s * 0.5, s * 0.09, s * 0.028, '#ffd94d');
    ctx.strokeStyle = 'rgba(255,122,46,' + (0.5 + erupt * 0.5) + ')';
    ctx.lineWidth = s * 0.03;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.48);
    ctx.quadraticCurveTo(s * 0.1, -s * 0.26, s * 0.05, -s * 0.02);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const rise = ((time * 0.7 + rnd(i)) % 1);
      ellipse(ctx, Math.sin(seed * 20 + i * 2.4 + rise * 3) * s * 0.14,
        -s * 0.52 - rise * s * 0.5, s * 0.022, s * 0.022,
        'rgba(255,' + Math.round(180 - rise * 90) + ',60,' + (1 - rise) + ')');
    }
  } else if (type === 'falls') {
    // glowing waterfall pillar for the night finale
    ctx.fillStyle = '#241f3d';
    ctx.beginPath();
    ctx.moveTo(-s * 0.30, 0); ctx.lineTo(-s * 0.22, -s * 1.0);
    ctx.lineTo(s * 0.22, -s * 1.0); ctx.lineTo(s * 0.30, 0);
    ctx.closePath(); ctx.fill();
    const flow = ctx.createLinearGradient(0, -s, 0, 0);
    flow.addColorStop(0, 'rgba(160,240,255,0.95)');
    flow.addColorStop(1, 'rgba(80,160,255,0.55)');
    ctx.fillStyle = flow;
    ctx.fillRect(-s * 0.10, -s * 0.98, s * 0.20, s * 0.98);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 4; i++) {
      const yy = -(((time * 0.55 + rnd(i)) % 1) * s);
      ctx.fillRect(-s * 0.07 + rnd(i + 9) * s * 0.1, yy, s * 0.03, s * 0.14);
    }
    ellipse(ctx, 0, -s * 0.01, s * 0.26, s * 0.045, 'rgba(160,240,255,0.5)');
  } else if (type === 'lamp') {
    ctx.fillStyle = '#2a2a3d';
    ctx.fillRect(-s * 0.025, -s * 0.92, s * 0.05, s * 0.92);
    const glow = ctx.createRadialGradient(0, -s * 0.95, s * 0.02, 0, -s * 0.95, s * 0.34);
    glow.addColorStop(0, 'rgba(255,233,168,0.95)');
    glow.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -s * 0.95, s * 0.34, 0, Math.PI * 2); ctx.fill();
    ellipse(ctx, 0, -s * 0.95, s * 0.07, s * 0.09, '#ffe9a8');
  } else if (type === 'banner') {
    // pennant pole with a waving island flag
    ctx.fillStyle = '#4a3a28';
    ctx.fillRect(-s * 0.02, -s, s * 0.04, s);
    const flagColours = ['#ff5d8f', '#37c8d9', '#ffb400', '#2ee6a8', '#ff8a3d'];
    const colour = flagColours[Math.floor(rnd(3) * flagColours.length)];
    const wave = Math.sin(time * 5 + seed * 8) * s * 0.05;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.97 + wave, s * 0.55, -s * 0.86 + wave);
    ctx.quadraticCurveTo(s * 0.28, -s * 0.78, 0, -s * 0.72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(s * 0.16, -s * 0.87 + wave * 0.4, s * 0.055, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'sign') {
    ctx.fillStyle = '#5c4630';
    ctx.fillRect(-s * 0.03, -s * 0.55, s * 0.06, s * 0.55);
    const board = ctx.createLinearGradient(0, -s * 0.95, 0, -s * 0.55);
    board.addColorStop(0, '#8a5a2b'); board.addColorStop(1, '#6e451c');
    ctx.fillStyle = board;
    roundRectPath(ctx, -s * 0.42, -s * 0.95, s * 0.84, s * 0.42, s * 0.05);
    ctx.fill();
    ctx.strokeStyle = '#f4e6c9';
    ctx.lineWidth = Math.max(1, s * 0.02);
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold ' + Math.round(s * 0.17) + 'px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(palette && palette.signText ? palette.signText : 'GP', 0, -s * 0.68);
    drawSparkle(ctx, -s * 0.3, -s * 0.82, s * 0.05, '#ffd94d');
    drawSparkle(ctx, s * 0.3, -s * 0.82, s * 0.05, '#ffd94d');
  } else if (type === 'stand') {
    drawGrandstand(ctx, s, seed, time);
  }
  ctx.restore();
}

// A packed grandstand: tiered benches, a bobbing crowd, bunting overhead.
export function drawGrandstand(ctx, s, seed, time) {
  const width = s * 1.7;
  ctx.fillStyle = '#3d3550';
  ctx.fillRect(-width / 2, -s * 0.62, width, s * 0.62);
  const crowdColours = ['#ff5d8f', '#37c8d9', '#ffb400', '#2ee6a8', '#f4f1e6', '#ff8a3d', '#b388ff'];
  for (let row = 0; row < 4; row++) {
    const rowY = -s * (0.14 + row * 0.13);
    ctx.fillStyle = row % 2 ? '#4a4066' : '#443a5e';
    ctx.fillRect(-width / 2, rowY - s * 0.02, width, s * 0.05);
    const seats = 14;
    for (let i = 0; i < seats; i++) {
      const v = Math.sin(seed * 91 + row * 37 + i * 17) * 43758.5;
      const pick = v - Math.floor(v);
      const cx = -width / 2 + (i + 0.5) * (width / seats);
      const bob = Math.abs(Math.sin(time * 4 + pick * 9)) * s * 0.03;
      ctx.fillStyle = crowdColours[Math.floor(pick * crowdColours.length)];
      roundRectPath(ctx, cx - s * 0.045, rowY - s * 0.075 - bob, s * 0.09, s * 0.085, s * 0.03);
      ctx.fill();
      ellipse(ctx, cx, rowY - s * 0.105 - bob, s * 0.032, s * 0.032, '#f2c79b');
    }
  }
  // roof + bunting string
  ctx.fillStyle = '#e33f2e';
  ctx.beginPath();
  ctx.moveTo(-width / 2 - s * 0.08, -s * 0.66);
  ctx.lineTo(0, -s * 0.86);
  ctx.lineTo(width / 2 + s * 0.08, -s * 0.66);
  ctx.closePath(); ctx.fill();
  if (s > 110) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'bold ' + Math.round(s * 0.11) + 'px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMBER ARCHIPELAGO CUP', 0, -s * 0.70);
  }
  for (let i = 0; i <= 10; i++) {
    const bx = -width / 2 + (i / 10) * width;
    const by = -s * 0.64 + Math.sin(i / 10 * Math.PI) * s * 0.05;
    ctx.fillStyle = crowdColours[i % crowdColours.length];
    ctx.beginPath();
    ctx.moveTo(bx - s * 0.035, by);
    ctx.lineTo(bx + s * 0.035, by);
    ctx.lineTo(bx, by + s * 0.07);
    ctx.closePath(); ctx.fill();
  }
}

// Start/finish arch spanning the road, chequered band and track name.
export function drawFinishArch(ctx, x, y, roadHalfWidth, height, trackName, time) {
  ctx.save();
  ctx.translate(x, y);
  const postW = roadHalfWidth * 0.07;
  for (const side of [-1, 1]) {
    const px = side * (roadHalfWidth + postW * 0.8);
    const grad = ctx.createLinearGradient(px - postW / 2, 0, px + postW / 2, 0);
    grad.addColorStop(0, '#8a93a5'); grad.addColorStop(0.5, '#e8ecf4'); grad.addColorStop(1, '#6e7686');
    ctx.fillStyle = grad;
    ctx.fillRect(px - postW / 2, -height, postW, height);
    ellipse(ctx, px, -height - postW * 0.4, postW * 0.55, postW * 0.55, '#ffb400');
  }
  const beamH = height * 0.20;
  ctx.fillStyle = '#23232e';
  roundRectPath(ctx, -roadHalfWidth - postW, -height - beamH * 0.4, (roadHalfWidth + postW) * 2, beamH, beamH * 0.18);
  ctx.fill();
  // chequered band across the beam
  const squares = 18;
  const bandW = (roadHalfWidth + postW) * 2;
  for (let i = 0; i < squares; i++) {
    ctx.fillStyle = i % 2 ? '#f4f1e6' : '#23232e';
    ctx.fillRect(-bandW / 2 + i * bandW / squares, -height - beamH * 0.4, bandW / squares, beamH * 0.34);
    ctx.fillStyle = i % 2 ? '#23232e' : '#f4f1e6';
    ctx.fillRect(-bandW / 2 + i * bandW / squares, -height - beamH * 0.06, bandW / squares, beamH * 0.34);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold ' + Math.round(beamH * 0.42) + 'px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(trackName, 0, -height + beamH * 0.52);
  for (let i = 0; i < 9; i++) {
    const bx = -roadHalfWidth + (i / 8) * roadHalfWidth * 2;
    const by = -height + beamH * 0.62 + Math.sin(time * 3 + i) * beamH * 0.03;
    drawSparkle(ctx, bx, by, beamH * 0.09, i % 2 ? '#ffd94d' : '#ffffff');
  }
  ctx.restore();
}

// Nameplate that floats over a rival kart.
export function drawNameplate(ctx, x, y, name, colour, isLeader) {
  ctx.save();
  ctx.font = 'bold 11px Verdana, sans-serif';
  const w = ctx.measureText(name).width + 16;
  ctx.fillStyle = isLeader ? 'rgba(120,70,0,0.88)' : 'rgba(18,18,32,0.72)';
  roundRectPath(ctx, x - w / 2, y - 11, w, 17, 8);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(name, x, y + 2);
  ctx.restore();
}

// Speech bubble with a tail, for rival dialog during the race.
export function drawSpeechBubble(ctx, x, y, text, maxWidth) {
  ctx.save();
  ctx.font = 'bold 13px Verdana, sans-serif';
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 22;
  const h = lines.length * 17 + 16;
  ctx.fillStyle = 'rgba(255,252,240,0.96)';
  roundRectPath(ctx, x - w / 2, y - h, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#3d3550';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 2);
  ctx.lineTo(x + 10, y - 2);
  ctx.lineTo(x + 2, y + 12);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,252,240,0.96)';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a2438';
  ctx.textAlign = 'center';
  lines.forEach((l, i) => ctx.fillText(l, x, y - h + 22 + i * 17));
  ctx.restore();
  return h;
}
