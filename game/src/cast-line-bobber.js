// The line itself: casting arc, bobber on the water, ripples where it
// landed, and the taut line to a fish on the end of it while reeling.

export function rodTipFor(aimAngle, castSwing) {
  const base = { x: 318, y: 196 };
  return {
    x: base.x + Math.cos(aimAngle) * 26 - castSwing * 70,
    y: base.y + Math.sin(aimAngle) * 30 - castSwing * 46,
  };
}

// A cast in flight: the bobber follows a parabola from rod tip to splash.
export function castBobberPosition(from, to, t) {
  const x = from.x + (to.x - from.x) * t;
  const arc = Math.sin(t * Math.PI) * (90 + (to.x - from.x) * 0.22);
  const y = from.y + (to.y - from.y) * t - arc;
  return { x, y };
}

export function drawFishingLine(ctx, rodTip, bobber, sag, tension) {
  ctx.strokeStyle = tension > 0.75 ? 'rgba(255,120,110,.95)' : 'rgba(245,250,252,.92)';
  ctx.lineWidth = tension > 0.05 ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(rodTip.x, rodTip.y);
  const midX = (rodTip.x + bobber.x) / 2;
  const midY = (rodTip.y + bobber.y) / 2 + sag;
  ctx.quadraticCurveTo(midX, midY, bobber.x, bobber.y);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip, biteFlash) {
  ctx.save();
  ctx.translate(x, y + dip);
  if (biteFlash) {
    ctx.fillStyle = 'rgba(255,209,102,.45)';
    ctx.beginPath(); ctx.arc(0, -6, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(0, -5, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath(); ctx.arc(0, -5, 10, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,55,.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, -5, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#33414e';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, -26); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -28, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawRipples(ctx, x, y, time, strength) {
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * strength})`;
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 3; i++) {
    const phase = (time * 0.7 + i / 3) % 1;
    ctx.globalAlpha = (1 - phase) * strength;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 12 + phase * 52, 3.5 + phase * 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawSplash(ctx, particles) {
  ctx.fillStyle = 'rgba(235,250,255,.9)';
  for (const p of particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function makeSplashParticles(x, y, count, random) {
  const particles = [];
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (random() - 0.5) * 260,
      vy: -60 - random() * 220,
      size: 1.6 + random() * 3.4,
      life: 0.45 + random() * 0.4,
    });
  }
  return particles;
}

export function stepSplashParticles(particles, dt) {
  for (const p of particles) {
    p.life -= dt;
    p.vy += 640 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  return particles.filter((p) => p.life > 0);
}

// The aim guide while charging a cast: dotted arc and a landing ring, so
// power and aim are a decision, not a guess.
export function drawCastAim(ctx, rodTip, target, power) {
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 1; i <= 14; i++) {
    const pos = castBobberPosition(rodTip, target, i / 15);
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = power > 0.85 ? '#ffd166' : 'rgba(255,255,255,.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 4, 30, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
}
