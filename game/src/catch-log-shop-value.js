// The right-hand ledger that is always on screen: the catch log (species,
// weight, value), the shop that turns coins into better gear, and the big
// number the whole day is judged by — what the day was worth.

import { RARITY_COLOUR, FISHING_SPOTS } from './fish-species-value.js';
import { drawFish } from './fish-drawing.js';

export const PANEL_X = 872;
export const PANEL_W = 408;

export const SHOP_ITEMS = [
  { id: 'bait', name: 'Glow Bait', key: 'B', price: 35, maxLevel: 3,
    blurb: 'Bites come faster, rarer fish', icon: '●' },
  { id: 'rod', name: 'Carbon Rod', key: 'R', price: 60, maxLevel: 3,
    blurb: 'Reels faster, line holds more', icon: '╱' },
  { id: 'net', name: 'Lucky Net', key: 'N', price: 45, maxLevel: 3,
    blurb: 'Heavier fish, more value', icon: '◎' },
];

export function shopItemPrice(item, level) {
  return Math.round(item.price * (1 + level * 0.9));
}

export function drawCatchLogAndShop(ctx, game, time) {
  // Ledger board.
  const board = ctx.createLinearGradient(PANEL_X, 0, 1280, 720);
  board.addColorStop(0, '#17394f');
  board.addColorStop(1, '#0e2a3d');
  ctx.fillStyle = board;
  ctx.fillRect(PANEL_X, 0, PANEL_W, 720);
  ctx.fillStyle = '#f4b942';
  ctx.fillRect(PANEL_X, 0, 5, 720);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 30px Georgia, serif';
  ctx.fillText('CATCH LOG', PANEL_X + 24, 46);
  ctx.fillStyle = '#cfe8ef';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText(`${game.catches.length} fish caught`, PANEL_X + 24, 76);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fe3a8';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`${game.coins} coins`, 1256, 46);
  ctx.fillStyle = '#9fc6d8';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('in your purse', 1256, 70);
  ctx.textAlign = 'left';

  drawCatchLogRows(ctx, game);
  drawShopShelf(ctx, game, time);
  drawDayValue(ctx, game);
  drawSpotPicker(ctx, game);
}

function drawCatchLogRows(ctx, game) {
  const top = 92;
  ctx.fillStyle = 'rgba(255,255,255,.07)';
  roundRect(ctx, PANEL_X + 18, top, PANEL_W - 36, 252, 14);
  ctx.fill();
  if (game.catches.length === 0) {
    ctx.fillStyle = '#9fc6d8';
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText('No fish yet — cast a line', PANEL_X + 40, top + 52);
    ctx.fillText('into the water and wait', PANEL_X + 40, top + 82);
    ctx.fillText('for the bobber to dive.', PANEL_X + 40, top + 112);
    return;
  }
  const rows = game.catches.slice(-7).reverse();
  rows.forEach((entry, i) => {
    const y = top + 34 + i * 33;
    drawFish(ctx, entry.species, PANEL_X + 58, y - 6, 52, 0, time0() * 6 + i, 1);
    ctx.fillStyle = RARITY_COLOUR[entry.species.rarity];
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText(entry.species.name, PANEL_X + 96, y);
    ctx.fillStyle = '#cfe8ef';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(`${entry.weightKg.toFixed(2)} kg`, PANEL_X + 262, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(`${entry.value}c`, 1250, y);
    ctx.textAlign = 'left';
    if (i === 0 && game.flashCatch > 0) {
      ctx.strokeStyle = `rgba(255,209,102,${Math.min(1, game.flashCatch)})`;
      ctx.lineWidth = 2.5;
      roundRect(ctx, PANEL_X + 26, y - 26, PANEL_W - 52, 34, 9);
      ctx.stroke();
    }
  });
}

function time0() { return performance.now() / 1000; }

function drawShopShelf(ctx, game, time) {
  const top = 360;
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 25px Georgia, serif';
  ctx.fillText('SHOP — gear up', PANEL_X + 24, top);
  SHOP_ITEMS.forEach((item, i) => {
    const y = top + 14 + i * 62;
    const level = game.gear[item.id];
    const maxed = level >= item.maxLevel;
    const price = shopItemPrice(item, level);
    const affordable = !maxed && game.coins >= price;
    ctx.fillStyle = affordable ? 'rgba(255,209,102,.16)' : 'rgba(255,255,255,.06)';
    roundRect(ctx, PANEL_X + 18, y, PANEL_W - 36, 54, 12);
    ctx.fill();
    ctx.strokeStyle = affordable ? 'rgba(255,209,102,.75)' : 'rgba(255,255,255,.14)';
    ctx.lineWidth = 1.6;
    roundRect(ctx, PANEL_X + 18, y, PANEL_W - 36, 54, 12);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(item.icon, PANEL_X + 34, y + 36);
    ctx.fillStyle = '#f2f8fa';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`${item.name}  ${'★'.repeat(level)}${'☆'.repeat(item.maxLevel - level)}`, PANEL_X + 72, y + 25);
    ctx.fillStyle = '#9fc6d8';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(item.blurb, PANEL_X + 72, y + 46);
    ctx.textAlign = 'right';
    ctx.fillStyle = maxed ? '#8fe3a8' : affordable ? '#ffd166' : '#7d99a8';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(maxed ? 'MAX' : `${price}c`, 1214, y + 26);
    ctx.fillStyle = '#9fc6d8';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`press ${item.key}`, 1214, y + 47);
    ctx.textAlign = 'left';
  });
}

function drawDayValue(ctx, game) {
  const y = 576;
  ctx.fillStyle = 'rgba(255,209,102,.13)';
  roundRect(ctx, PANEL_X + 18, y, PANEL_W - 36, 62, 14);
  ctx.fill();
  ctx.fillStyle = '#cfe8ef';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('WHAT THE DAY WAS WORTH', PANEL_X + 34, y + 25);
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 34px Georgia, serif';
  ctx.fillText(`${game.dayValue} coins`, PANEL_X + 34, y + 56);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fc6d8';
  ctx.font = '600 16px system-ui, sans-serif';
  const best = game.bestCatch;
  ctx.fillText(best ? `best: ${best.species.name}` : 'best: —', 1250, y + 25);
  ctx.fillText(best ? `${best.weightKg.toFixed(2)} kg · ${best.value}c` : 'cast to begin', 1250, y + 50);
  ctx.textAlign = 'left';
}

function drawSpotPicker(ctx, game) {
  const y = 652;
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText('FISHING SPOT', PANEL_X + 24, y + 4);
  FISHING_SPOTS.forEach((spot, i) => {
    const x = PANEL_X + 18 + i * 126;
    const unlocked = game.catches.length >= spot.unlockCatches;
    const active = game.spot.id === spot.id;
    ctx.fillStyle = active ? '#f4b942' : unlocked ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.04)';
    roundRect(ctx, x, y + 14, 118, 42, 10);
    ctx.fill();
    ctx.fillStyle = active ? '#17394f' : unlocked ? '#eaf6fa' : '#6d8898';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unlocked ? `${spot.key} ${spot.name.split(' ').pop()}` : `🔒 ${spot.unlockCatches} fish`, x + 59, y + 34);
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(spot.name, x + 59, y + 50);
    ctx.textAlign = 'left';
  });
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
