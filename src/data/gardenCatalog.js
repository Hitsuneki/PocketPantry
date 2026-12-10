export const GARDEN_GRID_SIZE = 21;
export const GARDEN_TOTEM_ROW = 10;
export const GARDEN_TOTEM_COL = 10;

export const DECAY_WINDOWS_MS = {
  tilled_soil: 10 * 60 * 1000,
  raw_soil: 20 * 60 * 1000,
  pebbly_soil: 30 * 60 * 1000,
};

export const NEXT_DECAY_STATE = {
  tilled_soil: 'raw_soil',
  raw_soil: 'pebbly_soil',
  pebbly_soil: 'grassland',
};

export const LAWN_TEXTURES = [
  '/garden/tiles/Soft Lawn.svg',
  '/garden/tiles/Clover Lawn.svg',
  '/garden/tiles/Daisy Lawn.svg',
  '/garden/tiles/Meadow Tufts.svg',
].map((url) => encodeURI(url));

export const SOIL_TEXTURES = {
  pebbly_soil: encodeURI('/garden/tiles/Pebbly Soil.svg'),
  raw_soil: encodeURI('/garden/tiles/Packed Soil.svg'),
  tilled_soil: encodeURI('/garden/tiles/Tilled Garden Soil.svg'),
  planted: encodeURI('/garden/tiles/Tilled Garden Soil.svg'),
};

export const OVERLAY_TEXTURES = {
  weed_tuft: encodeURI('/garden/tiles/Small Grass Tuft.svg'),
  meadow_patch: encodeURI('/garden/tiles/Meadow Patch.svg'),
  wildflower: encodeURI('/garden/tiles/Wildflower Patch.svg'),
};

export function getDeterministicGrassVariant(userId = 1, row = 0, col = 0) {
  const uid = Number(userId) || 1;
  const raw =
    (Math.imul(uid, 73856093) ^ Math.imul(row, 19349663) ^ Math.imul(col, 83492791)) &
    0x7fffffff;
  return raw % 4;
}

export const GARDEN_TOOLS = [
  { id: 'scythe', hotkey: '1', label: 'Scythe', icon: '🗡️', upgradeKey: 'scythe', desc: 'Mow grass into pebbly soil (1–2 clippings + seed chance)' },
  { id: 'rake', hotkey: '2', label: 'Rake', icon: '🧹', upgradeKey: 'rake', desc: 'Clear pebbles into raw earth (1–2 mossy pebbles)' },
  { id: 'hoe', hotkey: '3', label: 'Hoe', icon: '⛏️', upgradeKey: 'hoe', desc: 'Till raw soil into furrowed rows' },
  { id: 'watering_can', hotkey: '4', label: 'Water', icon: '🚿', upgradeKey: 'watering_can', desc: 'Water crops (-25% remaining grow time)' },
  { id: 'harvest', hotkey: '5', label: 'Harvest', icon: '🧺', upgradeKey: null, desc: 'Gather ripe Stage 3 crops & rune chance' },
  { id: 'seeds', hotkey: '6', label: 'Seeds', icon: '🌱', upgradeKey: null, desc: 'Plant owned seeds onto tilled soil' },
  { id: 'fertilizer', hotkey: '7', label: 'Fertilizer', icon: '🧪', upgradeKey: null, desc: 'Apply Rich Loam or Star-Dust in Stage 1–2' },
];

export const TOOL_UPGRADE_TIERS = [
  { tier: 1, name: 'Starter', footprint: '1×1', cost: 0 },
  { tier: 2, name: 'Iron', footprint: '1×3', cost: 120 },
  { tier: 3, name: 'Starlight', footprint: '3×3', cost: 280 },
];

export function getAoETiles(row, col, tier = 1) {
  const coords = [];
  if (tier >= 3) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = row + dr;
        const c = col + dc;
        if (r >= 0 && r < GARDEN_GRID_SIZE && c >= 0 && c < GARDEN_GRID_SIZE) {
          coords.push({ row: r, col: c });
        }
      }
    }
    return coords;
  }
  if (tier === 2) {
    for (let dc = -1; dc <= 1; dc++) {
      const c = col + dc;
      if (row >= 0 && row < GARDEN_GRID_SIZE && c >= 0 && c < GARDEN_GRID_SIZE) {
        coords.push({ row, col: c });
      }
    }
    return coords;
  }
  if (row >= 0 && row < GARDEN_GRID_SIZE && col >= 0 && col < GARDEN_GRID_SIZE) {
    coords.push({ row, col });
  }
  return coords;
}

export const FERTILIZER_CATALOG = [
  {
    id: 'rich_loam_fertilizer',
    type: 'rich_loam',
    name: 'Rich Loam Fertilizer',
    icon: '🪴',
    bonusText: '+50% Harvest Yield',
    requiresCold: false,
  },
  {
    id: 'star_dust_fertilizer',
    type: 'star_dust',
    name: 'Star-Dust Fertilizer',
    icon: '✨',
    bonusText: '2× Yield & +15% Rune Chance',
    requiresCold: false,
  },
];
