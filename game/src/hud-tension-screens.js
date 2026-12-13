// Heads-up display over the water (catches counted, coins, time left in
// the day), the tension meter that makes reeling a reading game, and the
// title / end-of-day screens.

import { roundRect } from './catch-log-shop-value.js';
import { drawFish } from './fish-drawing.js';
import { RARITY_COLOUR } from './fish-species-value.js';

export function formatDayClock(secondsLeft) {
  const m = Math.floor(secondsLeft / 60);
  const s = Math.floor(secondsLeft % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function drawHud(ctx, game, skyLabel) {
  ctx.fillStyle = 'rgba(10,34,50,.62)';
  roundRect(ctx, 18, 16, 560, 58, 16);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText(`🎣 ${game.catches.length} caught`, 36, 54);
  ctx.fillStyle = '#8fe3a8';
  ctx.fillText(`🪙 ${game.dayValue}c`, 252, 54);
  ctx.fillStyle = game.timeLeft < 30 ? '#ff9d8a' : '#cfe8ef';
  ctx.fillText(`☀ ${skyLabel} ${formatDayClock(game.timeLeft)}`, 392, 54);

  // One-line instruction that always says what to do next.
  ctx.fillStyle = 'rgba(10,34,50,.62)';
  roundRect(ctx, 18, 84, 560, 40, 13);
  ctx.fill();
  ctx.fillStyle = '#eaf6fa';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(game.instruction, 36, 111);
}

// Tension while a fish is on the line: green is safe, red snaps the line,
// slack lets the fish shake free. The fish surges — read it, don't mash.
export function drawTensionMeter(ctx, game) {
  const x = 218, y = 636, w = 436, h = 30;
  ctx.fillStyle = 'rgba(10,34,50,.72)';
  roundRect(ctx, x - 14, y - 40, w + 28, 92, 16);
  ctx.fill();
  ctx.fillStyle = '#eaf6fa';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION — hold to reel, ease off in the red', x, y - 14);
  const gradient = ctx.createLinearGradient(x, 0, x + w, 0);
  gradient.addColorStop(0, '#7cc7ff');
  gradient.addColorStop(0.35, '#8fe3a8');
  gradient.addColorStop(0.72, '#ffd166');
  gradient.addColorStop(1, '#e63946');
  ctx.fillStyle = gradient;
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  const needleX = x + Math.min(1, game.tension) * w;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#17394f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(needleX, y - 7);
  ctx.lineTo(needleX - 9, y - 20);
  ctx.lineTo(needleX + 9, y - 20);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillRect(needleX - 2.5, y, 5, h);
  // Distance bar: how much line is still out.
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  roundRect(ctx, x, y + 38, w, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, x, y + 38, w * (1 - game.reelProgress), 10, 5);
  ctx.fill();
}

export function drawPowerMeter(ctx, power) {
  const x = 218, y = 636, w = 436, h = 30;
  ctx.fillStyle = 'rgba(10,34,50,.72)';
  roundRect(ctx, x - 14, y - 40, w + 28, 86, 16);
  ctx.fill();
  ctx.fillStyle = '#eaf6fa';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAST POWER — release to throw the line', x, y - 14);
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  const gradient = ctx.createLinearGradient(x, 0, x + w, 0);
  gradient.addColorStop(0, '#8fe3a8');
  gradient.addColorStop(0.7, '#ffd166');
  gradient.addColorStop(1, '#e63946');
  ctx.fillStyle = gradient;
  roundRect(ctx, x, y, Math.max(10, w * power), h, 9);
  ctx.fill();
}

export function drawTitleScreen(ctx, game, time) {
  ctx.fillStyle = 'rgba(8,28,44,.45)';
  ctx.fillRect(0, 0, 872, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 84px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 14;
  ctx.fillText('TIDE & TILL', 436, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#eaf6fa';
  ctx.font = 'italic 700 27px Georgia, serif';
  ctx.fillText('One day, one rod, a bay full of fish —', 436, 214);
  ctx.fillText('what will the day be worth?', 436, 250);

  const lines = [
    '🖱  Move mouse to aim · hold & release to cast the line',
    '❗  When the bobber dives, click / SPACE to hook the fish',
    '🎣  Hold to reel — keep tension out of the red or it snaps',
    '🪙  Every catch is counted in the log; spend coins in the shop',
    '1/2/3  new fishing spots unlock as your catch grows',
  ];
  ctx.font = '700 22px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 436, 322 + i * 40));

  const pulse = 1 + Math.sin(time * 4) * 0.03;
  ctx.save();
  ctx.translate(436, 578);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#f4b942';
  roundRect(ctx, -190, -34, 380, 68, 34);
  ctx.fill();
  ctx.fillStyle = '#17394f';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText('▶  START THE DAY', 0, 11);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawCatchCard(ctx, game, time) {
  const entry = game.lastCatch;
  if (!entry) return;
  const pop = Math.min(1, game.catchCardAge * 4);
  const scale = 0.8 + 0.2 * pop;
  ctx.save();
  ctx.translate(436, 300);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(13,42,61,.92)';
  roundRect(ctx, -250, -128, 500, 256, 24);
  ctx.fill();
  ctx.strokeStyle = RARITY_COLOUR[entry.species.rarity];
  ctx.lineWidth = 4;
  roundRect(ctx, -250, -128, 500, 256, 24);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 30px Georgia, serif';
  ctx.fillText(entry.species.rarity === 'legendary' ? '★ LEGENDARY CATCH ★' : 'CAUGHT!', 0, -88);
  drawFish(ctx, entry.species, 0, -18, 230, Math.sin(time * 6) * 0.08, time * 14, 1);
  ctx.fillStyle = RARITY_COLOUR[entry.species.rarity];
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(entry.species.name, 0, 58);
  ctx.fillStyle = '#eaf6fa';
  ctx.font = '700 25px system-ui, sans-serif';
  ctx.fillText(`${entry.weightKg.toFixed(2)} kg  ·  worth ${entry.value} coins`, 0, 96);
  ctx.fillStyle = '#9fc6d8';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(`catch #${game.catches.length} counted in the log →`, 0, 122);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawDaySummary(ctx, game) {
  ctx.fillStyle = 'rgba(8,28,44,.66)';
  ctx.fillRect(0, 0, 872, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 62px Georgia, serif';
  ctx.fillText('THE DAY IS DONE', 436, 150);
  ctx.fillStyle = '#eaf6fa';
  ctx.font = 'italic 700 25px Georgia, serif';
  ctx.fillText('The lantern is lit, the ledger is closed.', 436, 192);

  const speciesCount = new Set(game.catches.map((c) => c.species.id)).size;
  const totalKg = game.catches.reduce((sum, c) => sum + c.weightKg, 0);
  const rows = [
    ['Fish caught & counted', `${game.catches.length}`],
    ['Species in the log', `${speciesCount} of 10`],
    ['Total weight landed', `${totalKg.toFixed(2)} kg`],
    ['Best fish', game.bestCatch ? `${game.bestCatch.species.name} · ${game.bestCatch.value}c` : '—'],
    ['Coins left in purse', `${game.coins}c`],
  ];
  ctx.font = '700 26px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const y = 262 + i * 46;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fc6d8';
    ctx.fillText(label, 196, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f2f8fa';
    ctx.fillText(value, 676, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText(`THE DAY WAS WORTH ${game.dayValue} COINS`, 436, 536);
  ctx.fillStyle = '#f4b942';
  roundRect(ctx, 436 - 190, 572, 380, 64, 32);
  ctx.fill();
  ctx.fillStyle = '#17394f';
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillText('↻  FISH ANOTHER DAY', 436, 614);
  ctx.textAlign = 'left';
}
