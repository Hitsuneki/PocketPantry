import { toCafeRecipe, COOK_RECIPES } from './recipes';
import { INGREDIENT_CATALOG } from './catalog';
export { FLOOR_SWATCHES, WALL_SWATCHES } from './cafeCustomizationCatalog';

export const GRID_SIZE = 12;
export const WALL_HEIGHT = 7;

export const FACING_ORDER = ['N', 'E', 'S', 'W'];

export const PLACEABLE_CATALOG = {
  table: {
    id: 'table',
    name: 'Oak Bistro Table',
    category: 'furniture',
    cost: 40,
    description: 'Sturdy round oak table. Chairs facing into it become Active Seats!',
  },
  chair: {
    id: 'chair',
    name: 'Cushioned Chair',
    category: 'furniture',
    cost: 25,
    description: 'Rotate with R so its cushion faces directly into an adjacent table.',
  },
  counter: {
    id: 'counter',
    name: 'Pastry Counter',
    category: 'furniture',
    cost: 45,
    description: 'Cozy display counter for serving warm treats and greeting guests.',
  },
  refrigerator: {
    id: 'refrigerator',
    name: 'Refrigerator',
    category: 'furniture',
    cost: 180,
    description: 'Chilled storage for perishable ingredients. Capacity: 30 items.',
  },
  woven_basket: {
    id: 'woven_basket',
    name: 'Woven Basket',
    category: 'furniture',
    cost: 70,
    description: 'Room-temperature storage for food. Capacity: 20 items.',
  },
  pantry_crate: {
    id: 'pantry_crate',
    name: 'Pantry Crate',
    category: 'furniture',
    cost: 90,
    description: 'Dry storage for shelf-stable goods. Capacity: 25 items.',
  },
  decor: {
    id: 'decor',
    name: 'Potted Herb',
    category: 'furniture',
    cost: 30,
    description: 'A leafy accent to make your café feel more welcoming.',
  },
  oven: {
    id: 'oven',
    name: 'Hearthstone Oven',
    category: 'appliance',
    cost: 90,
    description: 'Bakes Patisserie tarts, croissants, and storybook loaves. Starts with 2 slots.',
  },
  stove: {
    id: 'stove',
    name: 'Warmhearth Cast-Iron Stove',
    category: 'appliance',
    cost: 95,
    description: 'Simmers Hearthcraft stews, risottos, and savory skillets. Starts with 2 slots.',
  },
  coffee_machine: {
    id: 'coffee_machine',
    name: 'Brass Espresso Brewer',
    category: 'appliance',
    cost: 95,
    description: 'Steams aromatic Cauldron Brews, lattes, and starlight infusions. Starts with 2 slots.',
  },
  microwave: {
    id: 'microwave',
    name: 'EmberQuick Warmer',
    category: 'appliance',
    cost: 75,
    description: 'Warms cozy mug cakes and quick confections in seconds. Starts with 2 slots.',
  },
};

export const APPLIANCE_TYPES = ['oven', 'stove', 'coffee_machine', 'microwave'];

export const STARTER_RECIPE_IDS = [
  'honeyberry_tart',        // Bake (Patisserie)
  'mooncap_grain_porridge', // Cook (Hearthcraft)
  'sunlit_oat_latte',       // Brew (Cauldron)
];

export function createStarterDiscoveries() {
  const nowTs = Date.now();
  const map = {};
  for (const id of STARTER_RECIPE_IDS) {
    map[id] = { discoveredAt: nowTs, bonusGold: 0, bonusRep: 0, starter: true };
  }
  return map;
}

export const RECIPES = COOK_RECIPES.map((recipe) => ({
  ...toCafeRecipe(recipe),
  unlocked: STARTER_RECIPE_IDS.includes(recipe.id),
}));

export const INVENTORY_ITEMS = {
  ingredients: [
    // Chilled perishables stored safely in Refrigerator (19/30) — unspoiled!
    { ...INGREDIENT_CATALOG.honeyberry, qty: 5, freshness: 100, expiresAt: null, storage: 'fridge' },
    { ...INGREDIENT_CATALOG.butter_pat, qty: 5, freshness: 100, expiresAt: null, storage: 'fridge' },
    { ...INGREDIENT_CATALOG.oat_milk, qty: 5, freshness: 100, expiresAt: null, storage: 'fridge' },
    { ...INGREDIENT_CATALOG.mooncap, qty: 4, freshness: 100, expiresAt: null, storage: 'fridge' },
    // Shelf-stable dry pantry staples — unspoiled!
    { ...INGREDIENT_CATALOG.golden_wheat, qty: 6, freshness: 100, expiresAt: null, storage: 'pantry' },
    { ...INGREDIENT_CATALOG.roasted_beans, qty: 5, freshness: 100, expiresAt: null, storage: 'pantry' },
    { ...INGREDIENT_CATALOG.cinnamon_sugar, qty: 5, freshness: 100, expiresAt: null, storage: 'pantry' },
    { ...INGREDIENT_CATALOG.whisper_oats, qty: 4, freshness: 100, expiresAt: null, storage: 'pantry' },
    { ...INGREDIENT_CATALOG.moondust_salt, qty: 4, freshness: 100, expiresAt: null, storage: 'pantry' },
    { ...INGREDIENT_CATALOG.starlight_mint, qty: 4, freshness: 100, expiresAt: null, storage: 'pantry' },
    { ...INGREDIENT_CATALOG.ember_thyme, qty: 3, freshness: 100, expiresAt: null, storage: 'pantry' },
    { ...INGREDIENT_CATALOG.dragon_pepper, qty: 2, freshness: 100, expiresAt: null, storage: 'pantry' },
    { ...INGREDIENT_CATALOG.starflower, qty: 2, freshness: 100, expiresAt: null, storage: 'pantry' },
    { ...INGREDIENT_CATALOG.grass_clippings, qty: 3, freshness: 100, expiresAt: null, storage: 'pantry' },
    { ...INGREDIENT_CATALOG.mossy_pebble, qty: 2, freshness: 100, expiresAt: null, storage: 'pantry' },
    { ...INGREDIENT_CATALOG.rich_loam_fertilizer, qty: 2, freshness: 100, expiresAt: null, storage: 'pantry' },
  ],
  spoiled: [],
  seeds: [
    { id: 'seed_honeyberry', name: 'Honeyberry Sprout', icon: '🌱', qty: 5, note: 'A sweet, hardy berry for the garden.', ingredientId: 'honeyberry', growSeconds: 36 },
    { id: 'seed_wheat', name: 'Cloud-Wheat Seed', icon: '🌾', qty: 6, note: 'Golden grain ready for a sunny plot.', ingredientId: 'golden_wheat', growSeconds: 30 },
    { id: 'seed_mint', name: 'Starlight Mint Cutting', icon: '🪴', qty: 4, note: 'A fragrant herb that glimmers at dusk.', ingredientId: 'starlight_mint', growSeconds: 42 },
    { id: 'seed_ember_thyme', name: 'Ember-Thyme Sprig', icon: '🌱', qty: 2, note: 'Copper savory herb for Hearthcraft pots.', ingredientId: 'ember_thyme', growSeconds: 36 },
    { id: 'seed_mooncap', name: 'Mooncap Spore', icon: '🍄', qty: 2, note: 'Velvety forest mushroom spore.', ingredientId: 'mooncap', growSeconds: 48 },
  ],
  runes: [
    { id: 'rune_hearth', name: 'Rune of Gentle Flame', icon: '🔥', qty: 3, note: 'Inscribes steady amber heat across Bakery Ovens and Cast-Iron Stoves.' },
    { id: 'rune_verdant', name: 'Verdant Dew Rune', icon: '🍃', qty: 2, note: 'Attracts woodland critters and enriches Garden beds.' },
    { id: 'rune_breeze', name: 'Zephyr Whisk Rune', icon: '💠', qty: 1, note: 'Aerates pastry doughs and brisk Cauldron stirs.' },
    { id: 'rune_cinder_whisk', name: 'Cinder-Whisk Rune', icon: '🪵', qty: 0, note: 'Etched copper sigil keeping sauces glossy and golden.' },
    { id: 'rune_bloomcraft', name: 'Briar-Bloom Rune', icon: '🌸', qty: 0, note: 'Twining blossom crest bound with morning dew.' },
    { id: 'rune_tide_whisper', name: 'Tide-Whisper Rune', icon: '🌊', qty: 0, note: 'Sea-glass talisman radiating cool lunar mist.' },
    { id: 'rune_starfall', name: 'Rune of Starfall', icon: '🌠', qty: 0, note: 'Celestial amethyst sigil humming like a pocket night sky.' },
    { id: 'rune_solstice', name: 'Solstice Hearth Rune', icon: '☀️', qty: 0, note: 'Radiant solstice emblem celebrating every cozy craft.' },
  ],
};

export const PETS_CATALOG = [
  {
    id: 'sprout_cat',
    name: 'Sprout Cat',
    species: 'Moss Tabby',
    bonusType: 'rep',
    bonusPct: 15,
    bonusLabel: '+15% Reputation',
    cost: 0,
    unlocked: true,
    tile: { row: 7, col: 4 },
    bio: 'A sleepy calico kitten with a lucky clover leaf on its head.',
  },
  {
    id: 'honey_pup',
    name: 'Honey Pup',
    species: 'Butterscotch Corgi',
    bonusType: 'gold',
    bonusPct: 10,
    bonusLabel: '+10% Gold Tips',
    cost: 120,
    unlocked: false,
    tile: { row: 7, col: 6 },
    bio: 'Wags its fluffy tail whenever pastries leave the oven, boosting tips!',
  },
  {
    id: 'cinnamon_bun',
    name: 'Cinnamon Bun',
    species: 'Puff Lop Bunny',
    bonusType: 'xp',
    bonusPct: 20,
    bonusLabel: '+20% Cooking XP',
    cost: 160,
    unlocked: false,
    tile: { row: 6, col: 3 },
    bio: 'Hops around guests with a tiny ribbon, inspiring your culinary craft.',
  },
];

export const CUSTOMER_CRITTERS = [
  { id: 'squirrel', name: 'Haru Urara', fur: '#D97706', accent: '#FEF3C7', ear: 'round' },
  { id: 'owl', name: 'Oguri Cap', fur: '#78716C', accent: '#FFFBEB', ear: 'tuft' },
  { id: 'hedgehog', name: 'Admire vega', fur: '#92400E', accent: '#FDE68A', ear: 'custom' },
  { id: 'fox', name: 'Still In Love', fur: '#FEE7D8', accent: '#68331F', ear: 'custom' },
  { id: 'doe', name: 'Admire Vega', fur: '#B45309', accent: '#FEF3C7', ear: 'long' },
  { id: 'oguri_cap', name: 'Oguri Cap', fur: '#E5E5E5', accent: '#6B7280', ear: 'custom' },
];

export const INITIAL_STAFF_ROSTER = [
  {
    id: 'staff_pip',
    code: 'PP-01',
    name: 'Kirara the maid',
    role: 'Maid',
    species: 'Amber Mouse',
    fur: '#F59E0B',
    hired: true,
    level: 1,
    hireCost: 0,
    upgradeBaseCost: 110,
    status: 'Working', // 'Working' | 'Cleaning' | 'Serving' | 'Checking Out' | 'Resting'
    stamina: 92,
    maxStamina: 100,
    capacity: 1,
    tasksCompleted: 0,
    tipsEarned: 12,
    baseTipsCap: 500,
    tipsCap: 500,
    workedMs: 0,
    overworked: false,
    restStartedAt: null,
    restEndsAt: null,
    restStartStamina: null,
    checkoutJob: null,
    cleanGold: 12,
    cleanRep: 2,
    tile: { row: 4, col: 5 },
    description: 'Free-roam hygiene loop: scrubs grimy workstations, wipes dirty tables, and sweeps floor stains.',
  },
  {
    id: 'staff_daisy',
    code: 'PP-02',
    name: 'Daisy Dustbunny',
    role: 'Maid',
    species: 'Cream Lop',
    fur: '#FDE68A',
    hired: false,
    level: 1,
    hireCost: 95,
    upgradeBaseCost: 125,
    status: 'Resting',
    stamina: 100,
    maxStamina: 100,
    capacity: 2,
    tasksCompleted: 0,
    tipsEarned: 0,
    baseTipsCap: 600,
    tipsCap: 600,
    workedMs: 0,
    overworked: false,
    restStartedAt: null,
    restEndsAt: null,
    restStartStamina: null,
    checkoutJob: null,
    cleanGold: 16,
    cleanRep: 3,
    tile: { row: 6, col: 4 },
    description: 'Swiftly scrubs workstations, wipes soiled tables, and sweeps stains for extra Gold tips.',
  },
  {
    id: 'staff_bramwell',
    code: 'PP-03',
    name: 'Bramwell Badger',
    role: 'Cashier',
    species: 'Silver Badger',
    fur: '#78716C',
    hired: false,
    level: 1,
    hireCost: 100,
    upgradeBaseCost: 130,
    status: 'Resting',
    stamina: 100,
    maxStamina: 100,
    capacity: 2,
    tasksCompleted: 0,
    tipsEarned: 0,
    baseTipsCap: 600,
    tipsCap: 600,
    workedMs: 0,
    overworked: false,
    restStartedAt: null,
    restEndsAt: null,
    restStartStamina: null,
    checkoutJob: null,
    goldBonusPct: 12,
    speedBonusPct: 15,
    tile: { row: 2, col: 4 },
    description: 'Auto-checks out queuing guests at the Counter & speeds up ovens.',
  },
  {
    id: 'staff_oatmeal',
    code: 'PP-04',
    name: 'Mao Mao',
    role: 'Cashier',
    species: 'River Otter',
    fur: '#B45309',
    hired: false,
    level: 1,
    hireCost: 145,
    upgradeBaseCost: 150,
    status: 'Resting',
    stamina: 100,
    maxStamina: 100,
    capacity: 3,
    tasksCompleted: 0,
    tipsEarned: 0,
    baseTipsCap: 750,
    tipsCap: 750,
    workedMs: 0,
    overworked: false,
    restStartedAt: null,
    restEndsAt: null,
    restStartStamina: null,
    checkoutJob: null,
    goldBonusPct: 18,
    speedBonusPct: 20,
    tile: { row: 2, col: 4 },
    description: 'Master register keeper who boosts tips and accelerates brew flow.',
  },
  {
    id: 'staff_finch',
    code: 'PP-05',
    name: 'Clover Finch',
    role: 'Waiter',
    species: 'Meadow Finch',
    fur: '#8EA276',
    hired: true,
    level: 1,
    hireCost: 0,
    upgradeBaseCost: 120,
    status: 'Working',
    stamina: 95,
    maxStamina: 100,
    capacity: 2,
    tasksCompleted: 0,
    tipsEarned: 8,
    baseTipsCap: 500,
    tipsCap: 500,
    workedMs: 0,
    overworked: false,
    restStartedAt: null,
    restEndsAt: null,
    restStartStamina: null,
    checkoutJob: null,
    tipBonus: 6,
    tile: { row: 3, col: 4 },
    description: 'Carries distinct counter foods to seated guests; carrying slots grow with level.',
  },
  {
    id: 'staff_maple',
    code: 'PP-06',
    name: 'Manhattan Cafe the waiter',
    role: 'Waiter',
    species: 'Honey Cub',
    fur: '#C86D51',
    hired: false,
    level: 1,
    hireCost: 135,
    upgradeBaseCost: 145,
    status: 'Resting',
    stamina: 100,
    maxStamina: 100,
    capacity: 3,
    tasksCompleted: 0,
    tipsEarned: 0,
    baseTipsCap: 700,
    tipsCap: 700,
    workedMs: 0,
    overworked: false,
    restStartedAt: null,
    restEndsAt: null,
    restStartStamina: null,
    checkoutJob: null,
    tipBonus: 10,
    tile: { row: 3, col: 6 },
    description: 'Carries more distinct counter foods across the dining floor for hefty Gold tips.',
  },
  {
    id: 'staff_sage',
    code: 'PP-07',
    name: 'Mei the chef',
    role: 'Chef',
    species: 'Copper Fox',
    fur: '#C86D51',
    hired: false,
    level: 1,
    hireCost: 160,
    upgradeBaseCost: 155,
    status: 'Resting',
    stamina: 100,
    maxStamina: 100,
    capacity: 3,
    tasksCompleted: 0,
    tipsEarned: 0,
    baseTipsCap: 750,
    tipsCap: 750,
    workedMs: 0,
    overworked: false,
    restStartedAt: null,
    restEndsAt: null,
    restStartStamina: null,
    checkoutJob: null,
    cookBonusPct: 2,
    tile: { row: 1, col: 5 },
    description: 'Reduces cook time and delivers finished appliance batches to the counter.',
  },
];

export const INITIAL_STAFF_SLOTS = {
  maid: 'staff_pip',
  cashier: null,
  waiter: 'staff_finch',
  chef: null,
  bonus: null,
  bonusUnlocked: false,
  bonusUnlockCost: 450,
};

export const INITIAL_STAFF = {
  maid: {
    id: 'maid',
    name: 'Kirara the maid',
    role: 'Maid',
    hired: true,
    level: 1,
    hireCost: 0,
    upgradeBaseCost: 110,
    repPerSparkle: 4,
    tile: { row: 4, col: 5 },
    description: 'Gathers cozy floor sparkles & crumbs for bonus Reputation.',
  },
  cashier: {
    id: 'cashier',
    name: 'Bramwell Badger',
    role: 'Cashier',
    hired: false,
    level: 0,
    hireCost: 100,
    upgradeBaseCost: 130,
    goldBonusPct: 12,
    speedBonusPct: 15,
    tile: { row: 2, col: 4 },
    description: 'Adds passive Gold bonus on served dishes and speeds up appliance timers.',
  },
};

export const MARKET_TOP_CATALOG = [
  {
    slotId: 'mkt_top_1',
    itemType: 'ingredient',
    itemId: 'honeyberry',
    name: 'Honeyberry Crate',
    icon: '🫐',
    bundleQty: 3,
    price: 45,
    maxStock: 3,
    restockSec: 25,
  },
  {
    slotId: 'mkt_top_2',
    itemType: 'ingredient',
    itemId: 'golden_wheat',
    name: 'Golden Wheat Sack',
    icon: '🌾',
    bundleQty: 4,
    price: 40,
    maxStock: 3,
    restockSec: 20,
  },
  {
    slotId: 'mkt_top_3',
    itemType: 'ingredient',
    itemId: 'oat_milk',
    name: 'Velvet Oat Milk',
    icon: '🥛',
    bundleQty: 3,
    price: 50,
    maxStock: 3,
    restockSec: 25,
  },
  {
    slotId: 'mkt_top_4',
    itemType: 'ingredient',
    itemId: 'butter_pat',
    name: 'Clover Butter Pack',
    icon: '🧈',
    bundleQty: 3,
    price: 48,
    maxStock: 3,
    restockSec: 25,
  },
  {
    slotId: 'mkt_top_5',
    itemType: 'seed',
    itemId: 'seed_honeyberry',
    name: 'Honeyberry Sprouts',
    icon: '🌱',
    bundleQty: 2,
    price: 55,
    maxStock: 2,
    restockSec: 30,
  },
  {
    slotId: 'mkt_top_6',
    itemType: 'rune',
    itemId: 'rune_hearth',
    name: 'Hearth Ember Rune',
    icon: '🔥',
    bundleQty: 1,
    price: 85,
    maxStock: 2,
    restockSec: 35,
  },
  {
    slotId: 'mkt_top_7',
    itemType: 'ingredient',
    itemId: 'roasted_beans',
    name: 'Acorn Coffee Beans',
    icon: '🫘',
    bundleQty: 3,
    price: 52,
    maxStock: 3,
    restockSec: 25,
  },
  {
    slotId: 'mkt_top_8',
    itemType: 'ingredient',
    itemId: 'cinnamon_sugar',
    name: 'Cinnamon Sugar Jar',
    icon: '✨',
    bundleQty: 3,
    price: 58,
    maxStock: 2,
    restockSec: 30,
  },
  {
    slotId: 'mkt_top_9',
    itemType: 'seed',
    itemId: 'seed_mint',
    name: 'Starlight Mint Cuttings',
    icon: '🪴',
    bundleQty: 2,
    price: 65,
    maxStock: 2,
    restockSec: 30,
  },
  {
    slotId: 'mkt_top_10',
    itemType: 'rune',
    itemId: 'rune_verdant',
    name: 'Verdant Dew Rune',
    icon: '🍃',
    bundleQty: 1,
    price: 90,
    maxStock: 2,
    restockSec: 35,
  },
  {
    slotId: 'mkt_top_11',
    itemType: 'ingredient',
    itemId: 'whisper_oats',
    name: 'Whisper-Mill Oats Sack',
    icon: '🥣',
    bundleQty: 3,
    price: 42,
    maxStock: 3,
    restockSec: 25,
  },
  {
    slotId: 'mkt_top_12',
    itemType: 'ingredient',
    itemId: 'moon_rice',
    name: 'Arborio Moon-Rice Bag',
    icon: '🍚',
    bundleQty: 3,
    price: 48,
    maxStock: 3,
    restockSec: 25,
  },
  {
    slotId: 'mkt_top_13',
    itemType: 'ingredient',
    itemId: 'clover_cheese',
    name: 'Clover-Aged Cheese Wheel',
    icon: '🧀',
    bundleQty: 2,
    price: 60,
    maxStock: 2,
    restockSec: 30,
  },
  {
    slotId: 'mkt_top_14',
    itemType: 'ingredient',
    itemId: 'dragon_pepper',
    name: 'Ember-Pod Pepper Tin',
    icon: '🌶️',
    bundleQty: 3,
    price: 54,
    maxStock: 2,
    restockSec: 28,
  },
  {
    slotId: 'mkt_top_15',
    itemType: 'ingredient',
    itemId: 'amber_honey',
    name: 'Amber Sun-Honey Jar',
    icon: '🍯',
    bundleQty: 3,
    price: 56,
    maxStock: 2,
    restockSec: 28,
  },
  {
    slotId: 'mkt_top_16',
    itemType: 'seed',
    itemId: 'seed_lavender',
    name: 'Whispering Lavender Slips',
    icon: '🪻',
    bundleQty: 2,
    price: 68,
    maxStock: 2,
    restockSec: 32,
  },
];

export const MARKET_BOTTOM_CATALOG = [
  {
    slotId: 'mkt_bot_1',
    unlockCost: 10000,
    itemType: 'ingredient',
    itemId: 'starlight_mint',
    name: 'Starlight Mint Bundle',
    icon: '🌿',
    bundleQty: 6,
    price: 95,
    maxStock: 3,
    restockSec: 25,
  },
  {
    slotId: 'mkt_bot_2',
    unlockCost: 12000,
    itemType: 'seed',
    itemId: 'seed_wheat',
    name: 'Bulk Wheat Seeds',
    icon: '🌾',
    bundleQty: 6,
    price: 85,
    maxStock: 3,
    restockSec: 25,
  },
  {
    slotId: 'mkt_bot_3',
    unlockCost: 15000,
    itemType: 'rune',
    itemId: 'rune_breeze',
    name: 'Zephyr Whisk Rune',
    icon: '💠',
    bundleQty: 2,
    price: 160,
    maxStock: 2,
    restockSec: 35,
  },
  {
    slotId: 'mkt_bot_4',
    unlockCost: 18000,
    itemType: 'ingredient',
    itemId: 'honeyberry',
    name: 'Grand Berry Crate',
    icon: '🫐',
    bundleQty: 10,
    price: 130,
    maxStock: 3,
    restockSec: 30,
  },
];

export function createInitialMarketState(now = Date.now()) {
  return {
    storageCap: 500,
    refreshCost: 50,
    nextGlobalRestockAt: now + 90_000,
    topShelf: MARKET_TOP_CATALOG.slice(0, 6).map((item) => ({
      ...item,
      stock: item.maxStock,
      restockAt: null,
    })),
    bottomShelf: MARKET_BOTTOM_CATALOG.map((item) => ({
      ...item,
      unlocked: false,
      stock: item.maxStock,
      restockAt: null,
    })),
  };
}

export function createInitialStash() {
  return [
    {
      stashId: 'stash_seed_chair_1',
      objectType: 'chair',
      facing: 'S',
      applianceState: null,
    },
    {
      stashId: 'stash_seed_table_1',
      objectType: 'table',
      facing: 'S',
      applianceState: null,
    },
  ];
}

export const INITIAL_TASKS = {
  missions: [
    {
      id: 'm_fix_seating',
      title: 'Arrange 4 Active Seats',
      description: 'Rotate or place chairs so 4 seats face directly into café tables.',
      metric: 'activeSeats',
      target: 4,
      rewardGold: 75,
      rewardXp: 35,
      rewardRep: 10,
      claimed: false,
    },
    {
      id: 'm_serve_3',
      title: 'Warm Hearth Opening',
      description: 'Cook and serve 3 dishes from your Oven, Stove, Coffee Brewer, or Warmer.',
      metric: 'dishesServed',
      target: 3,
      rewardGold: 90,
      rewardXp: 45,
      rewardRep: 12,
      claimed: false,
    },
    {
      id: 'm_harvest_3',
      title: 'First Garden Basket',
      description: 'Harvest 3 garden crops from your Garden plots.',
      metric: 'gardenHarvests',
      target: 3,
      rewardGold: 65,
      rewardXp: 30,
      rewardRep: 8,
      rewardItems: [{ type: 'seed', id: 'seed_mint', qty: 2 }],
      claimed: false,
    },
    {
      id: 'm_discover_recipe',
      title: 'A Recipe of Your Own',
      description: 'Craft 1 First-Discovery recipe in Bake, Cook, or Cauldron.',
      metric: 'recipesDiscovered',
      target: 1,
      rewardGold: 85,
      rewardXp: 40,
      rewardRep: 10,
      rewardItems: [{ type: 'rune', id: 'rune_breeze', qty: 1 }],
      claimed: false,
    },
    {
      id: 'm_serve_2',
      title: 'Café Service',
      description: 'Serve 2 dishes made at a Café appliance.',
      metric: 'dishesServed',
      target: 2,
      rewardGold: 70,
      rewardXp: 35,
      rewardRep: 8,
      claimed: false,
    },
    {
      id: 'm_upgrade_app',
      title: 'Expand Your Kitchen',
      description: 'Upgrade any appliance to Level 2 to unlock a 3rd cooking slot.',
      metric: 'appliancesUpgraded',
      target: 1,
      rewardGold: 120,
      rewardXp: 55,
      rewardRep: 15,
      claimed: false,
    },
  ],
  daily: [
    {
      id: 'd_tidy_floor',
      title: 'Tidy Café Sparkles',
      description: 'Tap 2 cozy floor sparkles (or let Pip sweep them) to keep things spotless.',
      metric: 'sparklesCleaned',
      target: 2,
      rewardGold: 45,
      rewardXp: 20,
      rewardRep: 8,
      claimed: false,
    },
    {
      id: 'd_brew_latte',
      title: 'Morning Rush Brew',
      description: 'Start at least 2 appliance cooking jobs today.',
      metric: 'jobsStarted',
      target: 2,
      rewardGold: 50,
      rewardXp: 25,
      rewardRep: 6,
      claimed: false,
    },
    {
      id: 'd_serve_guest',
      title: 'A Guest’s Favorite',
      description: 'Serve one café guest something fresh from the counter.',
      metric: 'dishesServed',
      target: 1,
      rewardGold: 40,
      rewardXp: 18,
      rewardRep: 5,
      claimed: false,
    },
  ],
  rewards: [
    {
      id: 'r_rep_30',
      title: 'Woodland Word-of-Mouth',
      description: 'Reach 30 Café Reputation from happy critters and clean floors.',
      metric: 'reputation',
      target: 30,
      rewardGold: 100,
      rewardXp: 40,
      rewardRep: 10,
      claimed: false,
    },
    {
      id: 'r_level_2',
      title: 'Apprentice Baker',
      description: 'Level up your Café Keeper profile to Level 2.',
      metric: 'level',
      target: 2,
      rewardGold: 140,
      rewardXp: 50,
      rewardRep: 20,
      claimed: false,
    },
    {
      id: 'r_level_5',
      title: 'Growing Café Name',
      description: 'Reach Keeper Level 5 and open the Cook station.',
      metric: 'level',
      target: 5,
      rewardGold: 250,
      rewardXp: 80,
      rewardRep: 15,
      claimed: false,
    },
  ],
};

export const INITIAL_MAIL = [
  {
    id: 'mail_welcome',
    sender: 'Mayor Barnaby Owl',
    subject: 'Welcome to Pocket Pantry!',
    body: 'Hoo-ray! Your cozy corner café is officially open. Check your chair angles—one chair near the right table looks turned the wrong way! Use Customize mode and press R to spin it toward the table.',
    timestamp: 'Just now',
    read: false,
    giftClaimed: false,
    gift: {
      gold: 60,
      rep: 5,
      label: '60 Gold + 5 Rep + 2 Honeyberry Seeds',
      items: [{ type: 'seed', id: 'seed_honeyberry', qty: 2 }],
    },
  },
  {
    id: 'mail_guild',
    sender: 'Hearth & Whisk Guild',
    subject: 'Starter Pantry Crates Delivered',
    body: 'We stocked your satchel with fresh Honeyberries, Golden Wheat, Oat Milk, and Cinnamon Sugar. Tap your Oven, Brass Espresso Brewer, or EmberQuick Warmer to start cooking!',
    timestamp: '10m ago',
    read: false,
    giftClaimed: false,
    gift: {
      gold: 40,
      rep: 5,
      label: '40 Gold + 5 Rep + 2 Mint Cuttings',
      items: [{ type: 'seed', id: 'seed_mint', qty: 2 }],
    },
  },
  {
    id: 'mail_garden',
    sender: 'Mossbell Gardeners’ Circle',
    subject: 'A little magic for your plots',
    body: 'Welcome, keeper! The garden is ready for its first planting. Please accept these starter runes and a few wheat seeds for the sunny plots.',
    timestamp: 'Just now',
    read: false,
    giftClaimed: false,
    gift: {
      gold: 20,
      rep: 2,
      label: '20 Gold + 3 Wheat Seeds + 1 Hearth Rune',
      items: [
        { type: 'seed', id: 'seed_wheat', qty: 3 },
        { type: 'rune', id: 'rune_hearth', qty: 1 },
      ],
    },
  },
];

export function getApplianceUpgradeCost(level) {
  return 80 + (level - 1) * 65;
}

export function getStaffUpgradeCost(staffMember) {
  if (!staffMember.hired) return staffMember.hireCost;
  return staffMember.upgradeBaseCost + (staffMember.level - 1) * 75;
}

export function createApplianceState(level = 1) {
  const slotCount = 2 + (level - 1);
  return {
    level,
    slots: Array.from({ length: slotCount }, () => ({
      recipeId: null,
      startedAt: null,
      completesAt: null,
    })),
  };
}

export function createStarterWallSegments() {
  const segments = {};
  for (let i = 0; i < GRID_SIZE; i++) {
    segments[`left-${i}`] = 'parchment_wainscot';
    segments[`right-${i}`] = 'parchment_wainscot';
  }
  return segments;
}

export function createStarterGrid() {
  const grid = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    const rowCells = [];
    for (let col = 0; col < GRID_SIZE; col++) {
      rowCells.push({
        floorSwatch: 'honey_oak',
        objectType: null,
        facing: 'S',
        applianceState: null,
      });
    }
    grid.push(rowCells);
  }

  const place = (row, col, objectType, facing = 'S', level = 1) => {
    const isAppliance = APPLIANCE_TYPES.includes(objectType);
    grid[row][col] = {
      ...grid[row][col],
      objectType,
      facing,
      applianceState: isAppliance ? createApplianceState(level) : null,
    };
  };

  // Back-wall kitchen line & storage (Hitsuneki / mizuhoshi default layout)
  place(0, 0, 'woven_basket', 'S');
  place(0, 1, 'refrigerator', 'S');
  place(0, 2, 'oven', 'E', 1);
  place(0, 3, 'microwave', 'S', 1);
  place(0, 4, 'coffee_machine', 'E', 1);

  // Counters face south, one tile in from the edge so both service sides stay open:
  // north (col - 1) for guests and the waiter, south (col + 1) for the chef and cashier.
  place(2, 1, 'counter', 'S');
  place(3, 1, 'counter', 'S');
  place(4, 1, 'counter', 'S');
  place(2, 4, 'pantry_crate', 'W');

  // Cozy dining tables & chairs (5 active seats)
  place(5, 8, 'chair', 'S');
  place(5, 9, 'table', 'S');

  place(9, 1, 'chair', 'S');
  place(9, 2, 'table', 'S');
  place(9, 3, 'chair', 'N');

  place(9, 8, 'chair', 'S');
  place(9, 9, 'table', 'S');
  place(9, 10, 'chair', 'N');

  return grid;
}

export function createInitialGardenPlots() {
  return Array.from({ length: 6 }, (_, index) => ({
    id: `garden_plot_${index + 1}`,
    seedId: null,
    startedAt: null,
    completesAt: null,
    tended: false,
  }));
}

export function createInitialGameState() {
  return {
    player: {
      name: 'Clover Pippin',
      title: 'Woodland Baker',
      level: 1,
      xp: 20,
      xpToNext: 100,
      gold: 320,
      platinumCoins: 0,
      reputation: 15,
      levelMilestonesClaimed: [],
      levelUpNotice: null,
    },
    activeMode: 'Cafe',
    workstationCleanliness: { bake: 100, cook: 100, cauldron: 100, rune: 100 },
    orderTickets: [],
    unlockedThemes: ['cozy_cartoon'],
    wallSwatch: 'parchment_wainscot',
    wallSegments: createStarterWallSegments(),
    wallCutaway: false,
    entrancePos: { row: 11, col: 5, facing: 'N' },
    exitPos: { row: 11, col: 7, facing: 'S' },
    customizeOpen: false,
    ignoreInventoryLimit: false,
    selectedTool: {
      tab: 'chairs',
      itemId: 'chair_cozy_cartoon',
      baseType: 'chair',
      theme_id: 'cozy_cartoon',
      variant_id: 'chair_cozy_cartoon',
      activeThemeId: 'cozy_cartoon',
      facing: 'S',
    },
    grid: createStarterGrid(),
    inventory: structuredClone(INVENTORY_ITEMS),
    recipes: structuredClone(RECIPES),
    firstDiscoveries: createStarterDiscoveries(),
    gardenPlots: createInitialGardenPlots(),
    gardenTiles: {},
    compostPoints: 0,
    gardenToolTiers: { scythe: 1, rake: 1, hoe: 1, watering_can: 1 },
    activeTotemRune: null,
    gardenActiveTool: 'smart',
    gardenAoeChoice: null,
    gardenSelectedSeedId: 'seed_honeyberry',
    gardenSelectedFertilizerId: 'rich_loam_fertilizer',
    wildForageReadyAt: 0,
    discoveredCombinations: [],
    lastCookResult: null,
    cafeStock: {},
    cafeOpen: true,
    pets: structuredClone(PETS_CATALOG),
    equippedPetId: 'sprout_cat',
    staff: structuredClone(INITIAL_STAFF),
    staffRoster: structuredClone(INITIAL_STAFF_ROSTER),
    staffSlots: structuredClone(INITIAL_STAFF_SLOTS),
    stash: createInitialStash(),
    market: createInitialMarketState(),
    customers: [],
    lastApothecaryResult: null,
    sparkles: [],
    recentCafeSales: [],
    activityLog: [],
    tasks: structuredClone(INITIAL_TASKS),
    mail: structuredClone(INITIAL_MAIL),
    stats: {
      dishesServed: 0,
      appliancesUpgraded: 0,
      sparklesCleaned: 0,
      jobsStarted: 0,
      gardenHarvests: 0,
      recipesDiscovered: 0,
      wildForages: 0,
      syntheses: 0,
      dishesStocked: 0,
      unitsSold: 0,
    },
    settings: {
      sfxEnabled: true,
      sfxVolume: 75,
      bgmEnabled: true,
      bgmVolume: 45,
      bgmShuffle: false,
    },
  };
}
