// Tide & Till — a complete fishing day. Cast a line into the water, read
// the bobber's bite, fight the fish on the end of the line with tension,
// count every catch in the log, and spend its value in the shop before
// dusk closes the ledger.

import { FISH_SPECIES, FISHING_SPOTS, pickFishSpecies, rollFishWeightKg, fishValueCoins } from './fish-species-value.js';
import { drawFish, drawFishShadow } from './fish-drawing.js';
import { SCENE, drawSkyAndWater, drawFisherAndRod } from './water-sky-pier.js';
import {
  rodTipFor, castBobberPosition, drawFishingLine, drawBobber, drawRipples,
  drawSplash, makeSplashParticles, stepSplashParticles, drawCastAim,
} from './cast-line-bobber.js';
import { drawCatchLogAndShop, SHOP_ITEMS, shopItemPrice, PANEL_X } from './catch-log-shop-value.js';
import {
  drawHud, drawTensionMeter, drawPowerMeter, drawTitleScreen,
  drawCatchCard, drawDaySummary,
} from './hud-tension-screens.js';
import { fishingSound, unlockFishingSound } from './sound-synth.js';

const canvas = document.getElementById('fishing-game-water-line-fish-catch-log-shop');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

// A seeded random so screenshot scenes are the same every render.
let seed = Number(params.get('seed') || 7) * 2654435761 % 4294967296;
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

const DAY_SECONDS = 180;

function newFishingDay() {
  return {
    state: 'title', // title aim charging casting waiting bite reeling caught summary
    time: 0, timeLeft: DAY_SECONDS,
    catches: [], coins: 0, dayValue: 0, bestCatch: null, lastCatch: null,
    gear: { bait: 0, rod: 0, net: 0 },
    spot: FISHING_SPOTS[0],
    aim: { x: 620, y: 520 }, power: 0, chargeDir: 1,
    bobber: { x: 620, y: 520 }, castFrom: null, castTo: null, castT: 0,
    biteTimer: 0, nibbleTimer: 0, biteWindow: 0, bobberDip: 0,
    hooked: null, tension: 0, reelProgress: 0, surgePhase: 0,
    snapTimer: 0, slackTimer: 0, fishPos: { x: 620, y: 520 },
    holding: false, instruction: 'Click START THE DAY',
    message: '', messageAge: 99, flashCatch: 0, catchCardAge: 0,
    particles: [], shadows: makeFishShadows(), reelClickTimer: 0,
  };
}

function makeFishShadows() {
  const shadows = [];
  for (let i = 0; i < 8; i++) {
    shadows.push({
      x: 300 + random() * 520, y: 440 + random() * 220,
      length: 54 + random() * 70, speed: (14 + random() * 26) * (random() < 0.5 ? -1 : 1),
      phase: random() * 9,
    });
  }
  return shadows;
}

let game = newFishingDay();
applyScreenshotScene(params.get('shot'));

// ---- input: mouse aim + hold/release, keyboard for everything ----
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * 1280 / rect.width,
    y: (event.clientY - rect.top) * 720 / rect.height,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const point = canvasPoint(event);
  if (point.x < PANEL_X) {
    game.aim.x = Math.max(320, Math.min(838, point.x));
    game.aim.y = Math.max(SCENE.waterY + 34, Math.min(648, point.y));
  }
});

canvas.addEventListener('pointerdown', (event) => {
  unlockFishingSound();
  const point = canvasPoint(event);
  if (point.x >= PANEL_X) { clickShopOrSpot(point); return; }
  pressAction();
});
window.addEventListener('pointerup', () => releaseAction());

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  unlockFishingSound();
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') { event.preventDefault(); pressAction(); }
  if (key === 'arrowleft') game.aim.x = Math.max(320, game.aim.x - 26);
  if (key === 'arrowright') game.aim.x = Math.min(838, game.aim.x + 26);
  if (key === 'arrowup') game.aim.y = Math.max(SCENE.waterY + 34, game.aim.y - 20);
  if (key === 'arrowdown') game.aim.y = Math.min(648, game.aim.y + 20);
  const spot = FISHING_SPOTS.find((s) => s.key === key);
  if (spot) chooseFishingSpot(spot);
  const item = SHOP_ITEMS.find((s) => s.key.toLowerCase() === key);
  if (item) buyShopItem(item);
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') releaseAction();
});

function pressAction() {
  game.holding = true;
  if (game.state === 'title' || game.state === 'summary') {
    const keepShadows = game.shadows;
    game = newFishingDay();
    game.shadows = keepShadows;
    game.state = 'aim';
    setInstruction('Aim with the mouse — hold to charge your cast');
  } else if (game.state === 'aim') {
    game.state = 'charging';
    game.power = 0;
    game.chargeDir = 1;
  } else if (game.state === 'bite') {
    hookTheFish();
  } else if (game.state === 'waiting') {
    setMessage('Too soon — that was only a nibble!');
    fishingSound.nibble();
  }
}

function releaseAction() {
  const wasHolding = game.holding;
  game.holding = false;
  if (wasHolding && game.state === 'charging') castTheLine();
}

function clickShopOrSpot(point) {
  SHOP_ITEMS.forEach((item, i) => {
    const y = 374 + i * 62;
    if (point.y >= y && point.y <= y + 54) buyShopItem(item);
  });
  FISHING_SPOTS.forEach((spot, i) => {
    const x = PANEL_X + 18 + i * 126;
    if (point.x >= x && point.x <= x + 118 && point.y >= 666 && point.y <= 708) chooseFishingSpot(spot);
  });
}

function chooseFishingSpot(spot) {
  if (game.catches.length < spot.unlockCatches) {
    setMessage(`${spot.name} unlocks at ${spot.unlockCatches} fish in the log`);
    fishingSound.denied();
    return;
  }
  if (game.state !== 'aim' && game.state !== 'title') return;
  game.spot = spot;
  setMessage(`${spot.name}: ${spot.blurb}`);
  fishingSound.buy();
}

function buyShopItem(item) {
  const level = game.gear[item.id];
  if (level >= item.maxLevel) { setMessage(`${item.name} is already maxed`); return; }
  const price = shopItemPrice(item, level);
  if (game.coins < price) {
    setMessage(`Need ${price} coins for ${item.name} — catch more fish!`);
    fishingSound.denied();
    return;
  }
  game.coins -= price;
  game.gear[item.id]++;
  setMessage(`${item.name} level ${game.gear[item.id]} — ${item.blurb}`);
  fishingSound.buy();
}

function setInstruction(text) { game.instruction = text; }
function setMessage(text) { game.message = text; game.messageAge = 0; }

// ---- the cast, the bite, the fight ----
function castTarget() {
  const reach = 0.38 + game.power * 0.72;
  return {
    x: 240 + (game.aim.x - 240) * reach,
    y: Math.max(SCENE.waterY + 30, Math.min(652, game.aim.y)),
  };
}

function castTheLine() {
  game.castFrom = rodTipFor(-0.4, 0.4);
  game.castTo = castTarget();
  game.castT = 0;
  game.state = 'casting';
  fishingSound.cast();
  setInstruction('The line is out… watch the bobber');
}

function landBobberInWater() {
  game.bobber = { ...game.castTo };
  game.state = 'waiting';
  const nearShadow = game.shadows.some((s) => Math.abs(s.x - game.bobber.x) < 110 && Math.abs(s.y - game.bobber.y) < 90);
  const spotPatience = game.spot.id === 'deep' ? 1.5 : game.spot.id === 'kelp' ? 1.15 : 0.85;
  game.biteTimer = (2.2 + random() * 3.4) * spotPatience
    * (nearShadow ? 0.55 : 1.25) / (1 + game.gear.bait * 0.35);
  game.nibbleTimer = 0.8 + random() * 1.2;
  game.particles.push(...makeSplashParticles(game.bobber.x, game.bobber.y, 16, random));
  fishingSound.splash(false);
  setInstruction(nearShadow ? 'Fish are circling your bobber…' : 'Quiet water — a fish will find it');
}

function fishBites() {
  const luck = game.gear.bait * 0.22 + (1 - game.timeLeft / DAY_SECONDS) * 0.35;
  const species = pickFishSpecies(game.spot, luck, random);
  const weightKg = rollFishWeightKg(species, random) * (1 + game.gear.net * 0.1);
  const value = Math.round(fishValueCoins(species, weightKg) * (1 + game.gear.net * 0.12));
  game.hooked = { species, weightKg, value };
  game.state = 'bite';
  game.biteWindow = 0.95;
  game.particles.push(...makeSplashParticles(game.bobber.x, game.bobber.y, 22, random));
  fishingSound.bite();
  setInstruction('❗ BITE! Click / SPACE to hook it!');
}

function hookTheFish() {
  game.state = 'reeling';
  game.tension = 0.45;
  game.reelProgress = 0;
  game.surgePhase = random() * 6;
  game.snapTimer = 0;
  game.slackTimer = 0;
  game.fishPos = { ...game.bobber };
  fishingSound.hook();
  setInstruction(`Fish on the line! Hold to reel, ease off when it surges`);
}

function landTheCatch() {
  const entry = game.hooked;
  game.catches.push(entry);
  game.coins += entry.value;
  game.dayValue += entry.value;
  if (!game.bestCatch || entry.value > game.bestCatch.value) game.bestCatch = entry;
  game.lastCatch = entry;
  game.flashCatch = 1.6;
  game.catchCardAge = 0;
  game.state = 'caught';
  game.particles.push(...makeSplashParticles(252, SCENE.waterY + 6, 42, random));
  fishingSound.splash(true);
  fishingSound.catchCoins(entry.value);
  const unlocked = FISHING_SPOTS.find((s) => s.unlockCatches === game.catches.length);
  setInstruction(unlocked ? `🎉 New spot unlocked: ${unlocked.name} (press ${unlocked.key})`
    : 'Counted in the log — cast again!');
}

function loseTheFish(reason) {
  game.hooked = null;
  game.state = 'aim';
  setMessage(reason);
  setInstruction('Aim with the mouse — hold to charge your cast');
}

// ---- update ----
function updateFishingGame(dt) {
  game.time += dt;
  game.messageAge += dt;
  game.flashCatch = Math.max(0, game.flashCatch - dt);
  game.particles = stepSplashParticles(game.particles, dt);
  for (const shadow of game.shadows) {
    shadow.x += shadow.speed * dt;
    shadow.phase += dt * 5;
    if (shadow.x > 900) shadow.x = 260;
    if (shadow.x < 240) shadow.x = 880;
  }

  const playing = !['title', 'summary'].includes(game.state);
  if (playing) {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      game.state = 'summary';
      fishingSound.dayEnd();
      return;
    }
  }

  if (game.state === 'charging') {
    game.power += game.chargeDir * dt * 0.85;
    if (game.power >= 1) { game.power = 1; game.chargeDir = -1; }
    if (game.power <= 0) { game.power = 0; game.chargeDir = 1; }
  } else if (game.state === 'casting') {
    game.castT += dt * 1.7;
    game.bobber = castBobberPosition(game.castFrom, game.castTo, Math.min(1, game.castT));
    if (game.castT >= 1) landBobberInWater();
  } else if (game.state === 'waiting') {
    game.biteTimer -= dt;
    game.nibbleTimer -= dt;
    game.bobberDip = Math.sin(game.time * 2.4) * 2.5;
    if (game.nibbleTimer <= 0 && game.biteTimer > 0.7) {
      game.nibbleTimer = 0.9 + random() * 1.6;
      game.bobberDip = 7;
      fishingSound.nibble();
      setMessage('Nibble… wait for the real dive');
    }
    if (game.biteTimer <= 0) fishBites();
  } else if (game.state === 'bite') {
    game.biteWindow -= dt;
    game.bobberDip = 13 + Math.sin(game.time * 30) * 3;
    if (game.biteWindow <= 0) {
      fishingSound.escape();
      loseTheFish('It spat the hook — strike faster next bite!');
    }
  } else if (game.state === 'reeling') {
    updateReelingFight(dt);
  } else if (game.state === 'caught') {
    game.catchCardAge += dt;
    if (game.catchCardAge > 2.4) {
      game.state = 'aim';
      game.hooked = null;
    }
  }
}

function updateReelingFight(dt) {
  const fish = game.hooked;
  game.surgePhase += dt * (1.5 + fish.species.fight * 0.55);
  const surge = Math.max(0, Math.sin(game.surgePhase)) ** 2; // the fish runs in bursts
  const rodPower = 1 + game.gear.rod * 0.3;
  if (game.holding) {
    game.tension += dt * (0.52 + surge * fish.species.fight * 0.5) / rodPower;
    game.reelProgress += dt * 0.16 * rodPower * (1.25 - game.tension) * (1 - surge * 0.45);
    game.reelClickTimer -= dt;
    if (game.reelClickTimer <= 0) {
      game.reelClickTimer = 0.09;
      fishingSound.reelClick(game.tension);
    }
  } else {
    game.tension -= dt * 0.85;
    game.reelProgress -= dt * 0.028 * fish.species.fight;
  }
  game.tension = Math.max(0, Math.min(1.15, game.tension));
  game.reelProgress = Math.max(0, Math.min(1, game.reelProgress));

  const startX = game.bobber.x, startY = game.bobber.y;
  game.fishPos.x = startX + (262 - startX) * game.reelProgress + Math.sin(game.time * 7) * 9 * surge;
  game.fishPos.y = startY + (SCENE.waterY + 26 - startY) * game.reelProgress
    + Math.sin(game.time * 5.2) * 12 - surge * 26;
  if (surge > 0.75 && random() < dt * 7) {
    game.particles.push(...makeSplashParticles(game.fishPos.x, SCENE.waterY + 8, 12, random));
    fishingSound.splash(false);
  }

  if (game.tension >= 1) {
    game.snapTimer += dt;
    if (game.snapTimer > 0.38) {
      fishingSound.lineSnap();
      loseTheFish('💥 The line snapped under the strain!');
      return;
    }
  } else game.snapTimer = 0;

  if (game.tension < 0.07 && game.reelProgress < 0.92) {
    game.slackTimer += dt;
    if (game.slackTimer > 1.25) {
      fishingSound.escape();
      loseTheFish('Too much slack — it shook the hook free');
      return;
    }
  } else game.slackTimer = 0;

  if (game.reelProgress >= 1) landTheCatch();
}

// ---- draw ----
function drawFishingGame() {
  const progress = 1 - game.timeLeft / DAY_SECONDS;
  const sky = drawSkyAndWater(ctx, progress, game.time, game.spot.id);

  for (const shadow of game.shadows) {
    drawFishShadow(ctx, shadow.x, shadow.y, shadow.length,
      shadow.speed > 0 ? 0 : Math.PI, shadow.phase);
  }

  const castSwing = game.state === 'charging' ? game.power * 0.7
    : game.state === 'casting' ? Math.max(0, 0.7 - game.castT) : 0;
  const aimAngle = Math.atan2(game.aim.y - 300, game.aim.x - 300);
  const rodTip = rodTipFor(aimAngle, castSwing);
  drawFisherAndRod(ctx, rodTip, game.state === 'reeling' ? game.tension : 0, castSwing, game.time);

  if (game.state === 'aim' || game.state === 'charging') {
    drawCastAim(ctx, rodTip, game.state === 'charging' ? castTarget() : game.aim,
      game.state === 'charging' ? game.power : 0.4);
    drawBobber(ctx, rodTip.x, rodTip.y + 26 + Math.sin(game.time * 3) * 3, 0, false);
    drawFishingLine(ctx, rodTip, { x: rodTip.x, y: rodTip.y + 18 }, 6, 0);
  }

  if (['casting', 'waiting', 'bite'].includes(game.state)) {
    const sag = game.state === 'bite' ? 4 : 34;
    drawFishingLine(ctx, rodTip, { x: game.bobber.x, y: game.bobber.y - 24 }, sag,
      game.state === 'bite' ? 0.7 : 0);
    if (game.state !== 'casting') {
      drawRipples(ctx, game.bobber.x, game.bobber.y, game.time, game.state === 'bite' ? 1.6 : 0.8);
    }
    drawBobber(ctx, game.bobber.x, game.bobber.y, game.bobberDip, game.state === 'bite');
    if (game.state === 'bite') {
      ctx.fillStyle = '#e63946';
      ctx.font = '800 64px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', game.bobber.x, game.bobber.y - 62 + Math.sin(game.time * 16) * 5);
      ctx.textAlign = 'left';
    }
  }

  if (game.state === 'reeling' && game.hooked) {
    drawFishingLine(ctx, rodTip, game.fishPos, 2, game.tension);
    const length = 92 + game.hooked.weightKg * 15;
    drawFish(ctx, game.hooked.species, game.fishPos.x, game.fishPos.y, length,
      Math.PI + Math.sin(game.time * 6) * 0.35, game.time * 16, 1);
    drawRipples(ctx, game.fishPos.x, SCENE.waterY + 10, game.time, 1.3);
  }

  if (game.state === 'caught' && game.lastCatch) {
    drawFishingLine(ctx, rodTip, { x: 262, y: SCENE.waterY - 30 }, 8, 0.3);
    drawFish(ctx, game.lastCatch.species, 262, SCENE.waterY - 6,
      96 + game.lastCatch.weightKg * 14, -0.5 + Math.sin(game.time * 9) * 0.2, game.time * 18, 1);
  }

  drawSplash(ctx, game.particles);
  drawCatchLogAndShop(ctx, game, game.time);
  if (game.state !== 'title' && game.state !== 'summary') drawHud(ctx, game, sky.label);

  if (game.state === 'charging') drawPowerMeter(ctx, game.power);
  if (game.state === 'reeling') drawTensionMeter(ctx, game);
  if (game.messageAge < 2.6 && game.state !== 'title') {
    ctx.fillStyle = 'rgba(10,34,50,.78)';
    ctx.font = '700 21px system-ui, sans-serif';
    const w = ctx.measureText(game.message).width + 44;
    ctx.beginPath();
    ctx.roundRect(436 - w / 2, 138, w, 44, 14);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'center';
    ctx.fillText(game.message, 436, 167);
    ctx.textAlign = 'left';
  }
  if (game.state === 'title') drawTitleScreen(ctx, game, game.time);
  if (game.state === 'caught') drawCatchCard(ctx, game, game.time);
  if (game.state === 'summary') drawDaySummary(ctx, game);
}

// Screenshot scenes: real game states, seeded, so the dossier shows the
// water, the line, a fish on the end of it, the counted catch and the log.
function applyScreenshotScene(shot) {
  if (!shot) return;
  const sample = [
    ['sun-perch', 1.12], ['ember-trout', 1.86], ['moon-carp', 3.42],
    ['kelp-pike', 2.74], ['coral-snapper', 2.18], ['storm-bass', 5.36],
  ];
  for (const [id, weightKg] of sample) {
    const species = FISH_SPECIES.find((f) => f.id === id);
    const value = fishValueCoins(species, weightKg);
    game.catches.push({ species, weightKg, value });
    game.dayValue += value;
    game.coins += value;
  }
  game.coins -= 35;
  game.gear.bait = 1;
  game.bestCatch = game.catches[game.catches.length - 1];
  game.spot = FISHING_SPOTS[1];
  game.timeLeft = 104;
  game.time = 12.4;

  if (shot === 'title') {
    game.state = 'title';
    game.catches = []; game.dayValue = 0; game.coins = 0; game.bestCatch = null;
    game.gear.bait = 0; game.spot = FISHING_SPOTS[0]; game.timeLeft = DAY_SECONDS;
  } else if (shot === 'cast') {
    game.state = 'charging';
    game.power = 0.68;
    game.aim = { x: 700, y: 512 };
    setInstruction('Aim with the mouse — hold to charge your cast');
  } else if (shot === 'fish') {
    const species = FISH_SPECIES.find((f) => f.id === 'golden-koi');
    game.hooked = { species, weightKg: 3.84, value: fishValueCoins(species, 3.84) };
    game.state = 'reeling';
    game.bobber = { x: 668, y: 520 };
    game.fishPos = { x: 560, y: 452 };
    game.tension = 0.62;
    game.reelProgress = 0.42;
    game.holding = true;
    setInstruction('Fish on the line! Hold to reel, ease off when it surges');
  } else if (shot === 'caught') {
    game.lastCatch = game.bestCatch;
    game.state = 'caught';
    game.catchCardAge = 1;
    game.flashCatch = 1.4;
    setInstruction('Counted in the log — cast again!');
  } else if (shot === 'summary') {
    game.state = 'summary';
    game.timeLeft = 0;
  }
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!params.get('shot')) updateFishingGame(dt);
  else game.time += dt * 0.25;
  drawFishingGame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
