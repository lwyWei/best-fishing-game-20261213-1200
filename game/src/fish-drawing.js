// Drawing one fish that looks like its species: body, tail, fins, eye and
// the pattern (stripes, spots, scales, glow) that names it in the water.

export function drawFish(ctx, species, x, y, length, angle, tailBeat, alpha = 1) {
  const h = length * (species.id === 'abyss-ray' ? 0.22 : species.id === 'lantern-eel' ? 0.2 : 0.38);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;

  // Tail, sweeping with the beat so a hooked fish visibly thrashes.
  const sweep = Math.sin(tailBeat) * length * 0.16;
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.42, 0);
  ctx.lineTo(-length * 0.68, -h * 0.85 + sweep);
  ctx.lineTo(-length * 0.6, sweep * 0.4);
  ctx.lineTo(-length * 0.68, h * 0.85 + sweep);
  ctx.closePath();
  ctx.fill();

  // Body: a plump teardrop, nose to the right.
  const gradient = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  gradient.addColorStop(0, species.body);
  gradient.addColorStop(0.65, species.body);
  gradient.addColorStop(1, species.belly);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(length * 0.5, 0);
  ctx.bezierCurveTo(length * 0.28, -h * 0.62, -length * 0.3, -h * 0.55, -length * 0.46, 0);
  ctx.bezierCurveTo(-length * 0.3, h * 0.55, length * 0.28, h * 0.62, length * 0.5, 0);
  ctx.fill();

  // Dorsal fin and side fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.05, -h * 0.42);
  ctx.quadraticCurveTo(length * 0.08, -h * 0.95, length * 0.24, -h * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(length * 0.12, h * 0.18);
  ctx.quadraticCurveTo(length * 0.02, h * 0.62, -length * 0.14, h * 0.3);
  ctx.closePath();
  ctx.fill();

  drawFishPattern(ctx, species, length, h);

  // Gill curve, eye, mouth.
  ctx.strokeStyle = 'rgba(20,40,55,.45)';
  ctx.lineWidth = Math.max(1.5, length * 0.02);
  ctx.beginPath();
  ctx.arc(length * 0.26, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(length * 0.36, -h * 0.14, length * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14232e';
  ctx.beginPath(); ctx.arc(length * 0.375, -h * 0.14, length * 0.03, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,55,.6)';
  ctx.beginPath();
  ctx.arc(length * 0.47, h * 0.08, length * 0.045, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

function drawFishPattern(ctx, species, length, h) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(length * 0.5, 0);
  ctx.bezierCurveTo(length * 0.28, -h * 0.62, -length * 0.3, -h * 0.55, -length * 0.46, 0);
  ctx.bezierCurveTo(-length * 0.3, h * 0.55, length * 0.28, h * 0.62, length * 0.5, 0);
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(20,45,60,.32)';
    for (let i = 0; i < 5; i++) {
      const sx = length * (0.22 - i * 0.15);
      ctx.beginPath();
      ctx.ellipse(sx, 0, length * 0.035, h * 0.55, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(60,25,15,.4)';
    const spots = [[0.2, -0.2], [0.02, 0.12], [-0.16, -0.14], [-0.3, 0.1], [0.3, 0.16], [-0.05, -0.3]];
    for (const [px, py] of spots) {
      ctx.beginPath(); ctx.arc(length * px, h * py, length * 0.035, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = Math.max(1, length * 0.012);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(length * (0.3 - i * 0.13), h * (-0.22 + row * 0.22), length * 0.07, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'glow') {
    ctx.fillStyle = species.fin;
    ctx.shadowColor = species.fin;
    ctx.shadowBlur = length * 0.12;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(length * (0.34 - i * 0.14), h * 0.18, length * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

// A dark fish shadow cruising under the surface, so the water reads alive
// and the player can aim a cast at where the fish actually are.
export function drawFishShadow(ctx, x, y, length, angle, tailBeat) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(8,38,58,.5)';
  const sweep = Math.sin(tailBeat) * length * 0.14;
  ctx.beginPath();
  ctx.moveTo(length * 0.5, 0);
  ctx.bezierCurveTo(length * 0.2, -length * 0.2, -length * 0.3, -length * 0.16, -length * 0.44, 0);
  ctx.lineTo(-length * 0.66, -length * 0.24 + sweep);
  ctx.lineTo(-length * 0.58, sweep * 0.4);
  ctx.lineTo(-length * 0.66, length * 0.24 + sweep);
  ctx.lineTo(-length * 0.44, 0);
  ctx.bezierCurveTo(-length * 0.3, length * 0.16, length * 0.2, length * 0.2, length * 0.5, 0);
  ctx.fill();
  ctx.restore();
}
