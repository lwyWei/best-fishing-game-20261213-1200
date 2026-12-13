// The scene the line is cast into: a sky that crosses the day, layered
// water with light on it, hills, a lighthouse, and the pier the fisher
// stands on. The water fills the lower half so a cast has somewhere to go.

export const SCENE = { width: 872, waterY: 392, pierX: 168, pierY: 392 };

const DAY_SKIES = [
  { at: 0.0, top: '#7ec8e3', mid: '#cdeef5', sun: '#fff3b0', waterTop: '#2e8fb8', waterDeep: '#14506e', label: 'Morning' },
  { at: 0.45, top: '#5fb2dd', mid: '#bfe9f7', sun: '#fff8d6', waterTop: '#2787b5', waterDeep: '#0f4767', label: 'Midday' },
  { at: 0.78, top: '#f2a65a', mid: '#ffd9a0', sun: '#ffdf8e', waterTop: '#3a7ca5', waterDeep: '#173f5c', label: 'Golden hour' },
  { at: 1.0, top: '#5b5f97', mid: '#e88ca0', sun: '#ffb3a0', waterTop: '#2c5f7c', waterDeep: '#122f47', label: 'Dusk' },
];

function mixColour(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

export function skyForDayProgress(progress) {
  let from = DAY_SKIES[0], to = DAY_SKIES[DAY_SKIES.length - 1];
  for (let i = 0; i < DAY_SKIES.length - 1; i++) {
    if (progress >= DAY_SKIES[i].at && progress <= DAY_SKIES[i + 1].at) {
      from = DAY_SKIES[i]; to = DAY_SKIES[i + 1]; break;
    }
  }
  const t = to.at === from.at ? 0 : (progress - from.at) / (to.at - from.at);
  const sky = { label: progress < 0.3 ? 'Morning' : progress < 0.65 ? 'Midday' : progress < 0.9 ? 'Golden hour' : 'Dusk' };
  for (const key of ['top', 'mid', 'sun', 'waterTop', 'waterDeep']) sky[key] = mixColour(from[key], to[key], t);
  return sky;
}

export function drawSkyAndWater(ctx, progress, time, spotId) {
  const sky = skyForDayProgress(progress);
  const gradient = ctx.createLinearGradient(0, 0, 0, SCENE.waterY);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(1, sky.mid);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SCENE.width, SCENE.waterY);

  // Sun travelling its arc; its glitter path lies on the water below.
  const sunX = 120 + progress * 620;
  const sunY = 300 - Math.sin(Math.min(1, progress * 1.15) * Math.PI) * 210;
  ctx.fillStyle = sky.sun;
  ctx.shadowColor = sky.sun;
  ctx.shadowBlur = 42;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;

  drawClouds(ctx, time);
  drawHillsAndLighthouse(ctx, progress);

  // Water: deep gradient, sun glitter, moving wave lines.
  const water = ctx.createLinearGradient(0, SCENE.waterY, 0, 720);
  water.addColorStop(0, sky.waterTop);
  water.addColorStop(1, sky.waterDeep);
  ctx.fillStyle = water;
  ctx.fillRect(0, SCENE.waterY, SCENE.width, 720 - SCENE.waterY);

  ctx.fillStyle = 'rgba(255,240,190,.35)';
  for (let i = 0; i < 26; i++) {
    const gy = SCENE.waterY + 8 + i * 12;
    const spread = 14 + i * 4.2;
    const gx = sunX + Math.sin(time * 1.7 + i * 2.3) * spread * 0.5;
    ctx.fillRect(gx - spread / 2, gy, spread * (0.5 + 0.5 * Math.abs(Math.sin(time + i))), 3);
  }
  ctx.strokeStyle = 'rgba(255,255,255,.34)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const wy = SCENE.waterY + 16 + row * 44;
    ctx.beginPath();
    for (let x = 0; x <= SCENE.width; x += 16) {
      const y = wy + Math.sin(x * 0.028 + time * 1.6 + row * 1.7) * 3.2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  if (spotId === 'kelp') drawKelpBed(ctx, time);
  if (spotId === 'deep') drawDeepChannel(ctx, time);
  drawPier(ctx, time);
  return sky;
}

function drawClouds(ctx, time) {
  ctx.fillStyle = 'rgba(255,255,255,.82)';
  const clouds = [[150, 78, 1], [430, 52, 0.75], [680, 96, 1.15], [300, 128, 0.6]];
  for (const [cx, cy, scale] of clouds) {
    const x = ((cx + time * 6 * scale) % (SCENE.width + 220)) - 110;
    ctx.beginPath();
    ctx.ellipse(x, cy, 58 * scale, 20 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 40 * scale, cy + 6 * scale, 44 * scale, 16 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 42 * scale, cy + 7 * scale, 40 * scale, 15 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gulls: two arcs each, drifting.
  ctx.strokeStyle = 'rgba(30,60,80,.65)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const gx = ((i * 230 + time * 22) % (SCENE.width + 120)) - 60;
    const gy = 70 + i * 26 + Math.sin(time * 2 + i) * 6;
    const flap = Math.sin(time * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.arc(gx - 11, gy + flap, 11, Math.PI * 1.15, Math.PI * 1.95);
    ctx.arc(gx + 11, gy + flap, 11, Math.PI * 1.05, Math.PI * 1.85);
    ctx.stroke();
  }
}

function drawHillsAndLighthouse(ctx, progress) {
  ctx.fillStyle = 'rgba(62,110,110,.55)';
  ctx.beginPath();
  ctx.moveTo(0, SCENE.waterY);
  ctx.quadraticCurveTo(180, 268, 380, SCENE.waterY);
  ctx.quadraticCurveTo(560, 292, 760, SCENE.waterY);
  ctx.lineTo(SCENE.width, SCENE.waterY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(44,88,92,.75)';
  ctx.beginPath();
  ctx.moveTo(420, SCENE.waterY);
  ctx.quadraticCurveTo(640, 300, SCENE.width, SCENE.waterY);
  ctx.closePath(); ctx.fill();

  // Lighthouse on the far point; its lamp matters more as dusk comes.
  const lx = 792, ly = SCENE.waterY;
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly); ctx.lineTo(lx - 9, ly - 86); ctx.lineTo(lx + 9, ly - 86); ctx.lineTo(lx + 13, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9534f';
  ctx.fillRect(lx - 11, ly - 62, 22, 15);
  ctx.fillRect(lx - 12, ly - 32, 24, 15);
  ctx.fillStyle = '#33414e';
  ctx.fillRect(lx - 11, ly - 98, 22, 13);
  ctx.beginPath(); ctx.moveTo(lx - 14, ly - 98); ctx.lineTo(lx, ly - 112); ctx.lineTo(lx + 14, ly - 98); ctx.closePath(); ctx.fill();
  const lamp = 0.25 + progress * 0.75;
  ctx.fillStyle = `rgba(255,214,110,${lamp})`;
  ctx.shadowColor = '#ffd66e'; ctx.shadowBlur = 26 * lamp;
  ctx.beginPath(); ctx.arc(lx, ly - 92, 6, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
}

function drawKelpBed(ctx, time) {
  ctx.strokeStyle = 'rgba(46,140,84,.8)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const kx = 330 + i * 58;
    ctx.beginPath();
    ctx.moveTo(kx, 720);
    ctx.quadraticCurveTo(kx + Math.sin(time + i) * 22, 600, kx + Math.sin(time * 0.8 + i * 2) * 34, 486);
    ctx.stroke();
    ctx.fillStyle = 'rgba(72,180,105,.75)';
    ctx.beginPath();
    ctx.ellipse(kx + Math.sin(time * 0.8 + i * 2) * 34, 486, 12, 24, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = 'butt';
}

function drawDeepChannel(ctx, time) {
  ctx.fillStyle = 'rgba(6,26,48,.42)';
  ctx.beginPath();
  ctx.ellipse(560, 640, 330, 120, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180,230,255,.5)';
  for (let i = 0; i < 22; i++) {
    const bx = 300 + ((i * 137) % 520);
    const by = 700 - ((time * 26 + i * 53) % 250);
    ctx.beginPath(); ctx.arc(bx, by, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPier(ctx, time) {
  // Planks, posts into the water, a bucket and a lantern for dusk.
  ctx.fillStyle = '#8a5a36';
  ctx.fillRect(0, SCENE.pierY - 14, SCENE.pierX + 46, 16);
  ctx.fillStyle = '#a06a3e';
  for (let x = 4; x < SCENE.pierX + 40; x += 30) ctx.fillRect(x, SCENE.pierY - 14, 24, 5);
  ctx.fillStyle = '#6e4525';
  for (const px of [26, 104, 182]) ctx.fillRect(px, SCENE.pierY, 13, 190);
  ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.lineWidth = 2;
  for (const px of [32, 110, 188]) {
    ctx.beginPath();
    ctx.ellipse(px, SCENE.waterY + 16 + Math.sin(time * 2 + px) * 2, 22, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Bucket of bait and the day's lantern.
  ctx.fillStyle = '#c7434f';
  ctx.beginPath();
  ctx.moveTo(38, SCENE.pierY - 44); ctx.lineTo(74, SCENE.pierY - 44);
  ctx.lineTo(69, SCENE.pierY - 14); ctx.lineTo(43, SCENE.pierY - 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(40, SCENE.pierY - 50, 32, 8);
  ctx.strokeStyle = '#33414e'; ctx.lineWidth = 3;
  ctx.strokeRect(84, SCENE.pierY - 52, 20, 30);
  ctx.fillStyle = '#ffd66e';
  ctx.shadowColor = '#ffd66e'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(94, SCENE.pierY - 37, 6, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
}

// The fisher, rod in hand; the rod bends with the line's tension, so the
// fight is readable in the fisher's arms as well as the meter.
export function drawFisherAndRod(ctx, rodTip, tension, castSwing, time) {
  const fx = 150, fy = SCENE.pierY - 14;
  const lean = tension * 10 - castSwing * 8;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.strokeStyle = '#2c4a63';
  ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-13, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(17, 0); ctx.stroke();
  // Coat, head, hat.
  ctx.fillStyle = '#e07b39';
  ctx.beginPath();
  ctx.moveTo(-16, -48); ctx.quadraticCurveTo(-20 + lean, -104, -4 + lean, -112);
  ctx.lineTo(16 + lean, -108); ctx.quadraticCurveTo(20, -70, 15, -48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(5 + lean, -126, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4b942';
  ctx.beginPath(); ctx.ellipse(5 + lean, -136, 25, 7, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(5 + lean, -138, 14, Math.PI, 0); ctx.fill();
  // Arms to the rod handle.
  const handX = 34 + lean, handY = -96;
  ctx.strokeStyle = '#c9652e'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(8 + lean, -102); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6 + lean, -94); ctx.lineTo(handX - 12, handY + 12); ctx.stroke();
  ctx.restore();

  // Rod: a curve from the hands to the tip, bowed by tension.
  const handle = { x: fx + 22 + lean, y: fy - 88 };
  const bow = tension * 46 + castSwing * 30;
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(handle.x - 26, handle.y + 20);
  ctx.quadraticCurveTo(
    (handle.x + rodTip.x) / 2, (handle.y + rodTip.y) / 2 + bow * 0.4,
    rodTip.x, rodTip.y,
  );
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#8d6e63';
  ctx.beginPath();
  ctx.moveTo(handle.x, handle.y);
  ctx.quadraticCurveTo((handle.x + rodTip.x) / 2, (handle.y + rodTip.y) / 2 + bow * 0.4, rodTip.x, rodTip.y);
  ctx.stroke();
  ctx.lineCap = 'butt';
  return handle;
}
