// The fish of the bay: every species has a rarity, a weight range and a
// market value per kilogram, so the catch log can price what the day was worth.

export const FISH_SPECIES = [
  { id: 'glass-minnow', name: 'Glass Minnow', rarity: 'common', minKg: 0.1, maxKg: 0.5,
    coinsPerKg: 6, body: '#bfe6ef', belly: '#eefbfd', fin: '#7fc4d8', pattern: 'plain', fight: 0.35, depth: 0.25 },
  { id: 'sun-perch', name: 'Sun Perch', rarity: 'common', minKg: 0.3, maxKg: 1.4,
    coinsPerKg: 11, body: '#f4b942', belly: '#ffe3a3', fin: '#e07b39', pattern: 'stripes', fight: 0.5, depth: 0.35 },
  { id: 'ember-trout', name: 'Ember Trout', rarity: 'common', minKg: 0.5, maxKg: 2.6,
    coinsPerKg: 16, body: '#c96f4a', belly: '#f6d7b8', fin: '#8f4630', pattern: 'spots', fight: 0.75, depth: 0.45 },
  { id: 'moon-carp', name: 'Moon Carp', rarity: 'uncommon', minKg: 1.2, maxKg: 5.5,
    coinsPerKg: 14, body: '#d9d4e8', belly: '#f4f1ff', fin: '#9a8fc7', pattern: 'scales', fight: 0.9, depth: 0.55 },
  { id: 'kelp-pike', name: 'Kelp Pike', rarity: 'uncommon', minKg: 1.0, maxKg: 4.8,
    coinsPerKg: 22, body: '#4e8d5a', belly: '#cfe8c9', fin: '#2f5d3a', pattern: 'stripes', fight: 1.15, depth: 0.5 },
  { id: 'coral-snapper', name: 'Coral Snapper', rarity: 'uncommon', minKg: 0.8, maxKg: 3.9,
    coinsPerKg: 30, body: '#ef6f6c', belly: '#ffd9c9', fin: '#c7434f', pattern: 'spots', fight: 1.05, depth: 0.6 },
  { id: 'lantern-eel', name: 'Lantern Eel', rarity: 'rare', minKg: 0.7, maxKg: 3.2,
    coinsPerKg: 48, body: '#37506b', belly: '#9fd8e8', fin: '#ffd166', pattern: 'glow', fight: 1.3, depth: 0.8 },
  { id: 'storm-bass', name: 'Storm Bass', rarity: 'rare', minKg: 2.0, maxKg: 8.5,
    coinsPerKg: 42, body: '#5b7a99', belly: '#d7e6f2', fin: '#33506e', pattern: 'stripes', fight: 1.6, depth: 0.7 },
  { id: 'golden-koi', name: 'Golden Koi', rarity: 'legendary', minKg: 1.5, maxKg: 6.0,
    coinsPerKg: 120, body: '#ffc93c', belly: '#fff3c4', fin: '#ff8c42', pattern: 'scales', fight: 1.45, depth: 0.4 },
  { id: 'abyss-ray', name: 'Abyss Ray', rarity: 'legendary', minKg: 4.0, maxKg: 14.0,
    coinsPerKg: 85, body: '#2e2a55', belly: '#8f8fd0', fin: '#5750a8', pattern: 'glow', fight: 1.9, depth: 0.95 },
];

export const RARITY_COLOUR = {
  common: '#cfe8ef', uncommon: '#8fe3a8', rare: '#7cc7ff', legendary: '#ffd166',
};

// Which fish live at each spot, and how the day's light changes the odds.
export const FISHING_SPOTS = [
  { id: 'shallows', name: 'Sunlit Shallows', key: '1', unlockCatches: 0,
    blurb: 'Perch and minnows, quick bites',
    weights: { 'glass-minnow': 34, 'sun-perch': 34, 'ember-trout': 20, 'moon-carp': 8, 'golden-koi': 1 } },
  { id: 'kelp', name: 'Kelp Bed', key: '2', unlockCatches: 4,
    blurb: 'Pike and snapper hide in the green',
    weights: { 'sun-perch': 14, 'ember-trout': 22, 'kelp-pike': 28, 'coral-snapper': 24, 'moon-carp': 10, 'golden-koi': 2 } },
  { id: 'deep', name: 'Deep Channel', key: '3', unlockCatches: 9,
    blurb: 'Slow bites, heavy fish, real money',
    weights: { 'moon-carp': 16, 'storm-bass': 30, 'lantern-eel': 26, 'coral-snapper': 12, 'abyss-ray': 6, 'golden-koi': 3 } },
];

export function pickFishSpecies(spot, luck, random) {
  const entries = Object.entries(spot.weights);
  let total = 0;
  const weighted = entries.map(([id, weight]) => {
    const species = FISH_SPECIES.find((fish) => fish.id === id);
    const rareBoost = species.rarity === 'legendary' ? 1 + luck * 1.6
      : species.rarity === 'rare' ? 1 + luck * 0.9 : 1;
    total += weight * rareBoost;
    return { species, upto: total };
  });
  const roll = random() * total;
  return weighted.find((entry) => roll <= entry.upto).species;
}

export function rollFishWeightKg(species, random) {
  const t = Math.pow(random(), 1.6); // most fish are small; a few are trophies
  return species.minKg + (species.maxKg - species.minKg) * t;
}

export function fishValueCoins(species, weightKg) {
  const trophyBonus = weightKg > species.maxKg * 0.8 ? 1.5 : 1;
  return Math.max(1, Math.round(species.coinsPerKg * weightKg * trophyBonus));
}

export function describeCatch(species, weightKg) {
  return `${species.name} · ${weightKg.toFixed(2)} kg · ${fishValueCoins(species, weightKg)} coins`;
}
