export const GRID_SIZE = 12;
export const WALL_HEIGHT = 7;

export const FACING_ORDER = ['N', 'E', 'S', 'W'];

export const FLOOR_SWATCHES = [
  {
    id: 'honey_oak',
    name: 'Honey Oak Planks',
    light: '#FDE68A',
    mid: '#F59E0B',
    dark: '#D97706',
    grout: '#B45309',
    pattern: 'plank',
  },
  {
    id: 'cream_checker',
    name: 'Buttercream Checker',
    light: '#FFFBEB',
    mid: '#FEF3C7',
    dark: '#FDE68A',
    grout: '#D97706',
    pattern: 'checker',
  },
  {
    id: 'moss_flagstone',
    name: 'Sage Moss Stone',
    light: '#D1FAE5',
    mid: '#A7F3D0',
    dark: '#6EE7B7',
    grout: '#059669',
    pattern: 'stone',
  },
  {
    id: 'terracotta_tile',
    name: 'Hearth Terracotta',
    light: '#FFEDD5',
    mid: '#FDBA74',
    dark: '#FB923C',
    grout: '#C2410C',
    pattern: 'checker',
  },
  {
    id: 'amethyst_mosaic',
    name: 'Twilight Mosaic',
    light: '#EDE9FE',
    mid: '#DDD6FE',
    dark: '#C4B5FD',
    grout: '#6D28D9',
    pattern: 'stone',
  },
];

export const WALL_SWATCHES = [
  {
    id: 'parchment_wainscot',
    name: 'Storybook Parchment',
    top: '#FEF3C7',
    bottom: '#D97706',
    trim: '#78350F',
    accent: '#FDE68A',
  },
  {
    id: 'sage_cottage',
    name: 'Sage Cottage Plaster',
    top: '#ECFDF5',
    bottom: '#059669',
    trim: '#064E3B',
    accent: '#A7F3D0',
  },
  {
    id: 'berry_blossom',
    name: 'Berry Blossom Wall',
    top: '#FFF1F2',
    bottom: '#E11D48',
    trim: '#881337',
    accent: '#FECDD3',
  },
  {
    id: 'twilight_stucco',
    name: 'Twilight Stucco',
    top: '#F5F3FF',
    bottom: '#6D28D9',
    trim: '#4C1D95',
    accent: '#DDD6FE',
  },
];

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
  oven: {
    id: 'oven',
    name: 'Hearthstone Oven',
    category: 'appliance',
    cost: 90,
    description: 'Bakes flaky tarts and storybook loaves. Starts with 2 slots.',
  },
  coffee_machine: {
    id: 'coffee_machine',
    name: 'Brass Espresso Brewer',
    category: 'appliance',
    cost: 95,
    description: 'Steams aromatic lattes and herbal teas. Starts with 2 slots.',
  },
  microwave: {
    id: 'microwave',
    name: 'EmberQuick Warmer',
    category: 'appliance',
    cost: 75,
    description: 'Warms cozy mug cakes and quick snacks in seconds. Starts with 2 slots.',
  },
};

export const APPLIANCE_TYPES = ['oven', 'coffee_machine', 'microwave'];

export const RECIPES = [
  {
    id: 'honeyberry_tart',
    name: 'Honeyberry Tart',
    appliance: 'oven',
    unlocked: true,
    durationSec: 12,
    goldReward: 42,
    xpReward: 22,
    repReward: 6,
    emoji: '🥧',
    ingredients: {
      honeyberry: 2,
      golden_wheat: 1,
      butter_pat: 1,
    },
    description: 'Flaky golden crust overflowing with wild sun-warmed honeyberries.',
  },
  {
    id: 'moonglow_latte',
    name: 'Moonglow Oat Latte',
    appliance: 'coffee_machine',
    unlocked: true,
    durationSec: 10,
    goldReward: 38,
    xpReward: 18,
    repReward: 7,
    emoji: '☕',
    ingredients: {
      roasted_beans: 1,
      oat_milk: 2,
      starlight_mint: 1,
    },
    description: 'Velvety oat foam swirled with starlight mint and toasted espresso.',
  },
  {
    id: 'cinnamon_mug_cake',
    name: 'Cinnamon Mug Cake',
    appliance: 'microwave',
    unlocked: true,
    durationSec: 7,
    goldReward: 28,
    xpReward: 14,
    repReward: 5,
    emoji: '🧁',
    ingredients: {
      golden_wheat: 1,
      cinnamon_sugar: 1,
      butter_pat: 1,
    },
    description: 'Warm, pillowy sponge cake steamed in a speckled stoneware mug.',
  },
  {
    id: 'brioche_sun_bun',
    name: 'Brioche Sun Bun',
    appliance: 'oven',
    unlocked: false,
    durationSec: 18,
    goldReward: 60,
    xpReward: 30,
    repReward: 10,
    emoji: '🥐',
    ingredients: {
      golden_wheat: 2,
      butter_pat: 2,
      cinnamon_sugar: 1,
    },
    description: 'Braided butter brioche glazed with amber honey.',
  },
  {
    id: 'emerald_matcha_brew',
    name: 'Emerald Sage Tea',
    appliance: 'coffee_machine',
    unlocked: false,
    durationSec: 14,
    goldReward: 52,
    xpReward: 24,
    repReward: 9,
    emoji: '🍵',
    ingredients: {
      starlight_mint: 2,
      oat_milk: 1,
    },
    description: 'Soothing woodland infusion frothed to a soft jade cloud.',
  },
  {
    id: 'melted_berry_toast',
    name: 'Melted Berry Toastie',
    appliance: 'microwave',
    unlocked: false,
    durationSec: 9,
    goldReward: 35,
    xpReward: 16,
    repReward: 6,
    emoji: '🍞',
    ingredients: {
      golden_wheat: 1,
      honeyberry: 1,
      butter_pat: 1,
    },
    description: 'Quick toasted slice topped with bubbling berry compote.',
  },
];

export const INVENTORY_ITEMS = {
  ingredients: [
    { id: 'honeyberry', name: 'Honeyberry', icon: '🫐', qty: 8, rarity: 'Common' },
    { id: 'golden_wheat', name: 'Golden Wheat', icon: '🌾', qty: 10, rarity: 'Common' },
    { id: 'butter_pat', name: 'Clover Butter', icon: '🧈', qty: 8, rarity: 'Common' },
    { id: 'roasted_beans', name: 'Acorn Coffee Beans', icon: '🫘', qty: 7, rarity: 'Common' },
    { id: 'oat_milk', name: 'Velvet Oat Milk', icon: '🥛', qty: 8, rarity: 'Common' },
    { id: 'cinnamon_sugar', name: 'Cinnamon Sugar', icon: '✨', qty: 7, rarity: 'Uncommon' },
    { id: 'starlight_mint', name: 'Starlight Mint', icon: '🌿', qty: 6, rarity: 'Uncommon' },
  ],
  seeds: [
    { id: 'seed_honeyberry', name: 'Honeyberry Sprout', icon: '🌱', qty: 5, note: 'Grows in Foraging Glade (M2)' },
    { id: 'seed_wheat', name: 'Golden Wheat Seed', icon: '🌾', qty: 6, note: 'Grows in Sunny Meadow (M2)' },
    { id: 'seed_mint', name: 'Starlight Mint Cutting', icon: '🪴', qty: 4, note: 'Grows in Moonlit Brook (M2)' },
  ],
  runes: [
    { id: 'rune_hearth', name: 'Hearth Ember Rune', icon: '🔥', qty: 3, note: 'Infuses ovens with cozy warmth' },
    { id: 'rune_verdant', name: 'Verdant Dew Rune', icon: '🍃', qty: 2, note: 'Attracts woodland critters' },
    { id: 'rune_breeze', name: 'Zephyr Whisk Rune', icon: '💠', qty: 1, note: 'Speeds up Apothecary brews' },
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

export const INITIAL_STAFF = {
  maid: {
    id: 'maid',
    name: 'Pip the Sweeper',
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
      description: 'Cook and serve 3 dishes from your Oven, Coffee Machine, or Microwave.',
      metric: 'dishesServed',
      target: 3,
      rewardGold: 90,
      rewardXp: 45,
      rewardRep: 12,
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
    gift: { gold: 60, rep: 5, label: '60 Gold + 5 Rep' },
  },
  {
    id: 'mail_guild',
    sender: 'Hearth & Whisk Guild',
    subject: 'Starter Pantry Crates Delivered',
    body: 'We stocked your satchel with fresh Honeyberries, Golden Wheat, Oat Milk, and Cinnamon Sugar. Tap your Oven, Brass Espresso Brewer, or EmberQuick Warmer to start cooking!',
    timestamp: '10m ago',
    read: false,
    giftClaimed: false,
    gift: { gold: 40, rep: 5, label: '40 Gold + 5 Rep' },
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

export function createStarterGrid() {
  const grid = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    const rowCells = [];
    for (let col = 0; col < GRID_SIZE; col++) {
      // Cozy rug-like checker accent in the dining center
      const inDiningRug = row >= 4 && row <= 7 && col >= 3 && col <= 9;
      rowCells.push({
        floorSwatch: inDiningRug ? 'cream_checker' : 'honey_oak',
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

  // Kitchen line near top-left wall
  place(1, 2, 'oven', 'S', 1);
  place(1, 3, 'coffee_machine', 'S', 1);
  place(1, 4, 'microwave', 'S', 1);
  place(2, 2, 'counter', 'S');
  place(2, 3, 'counter', 'S');
  place(2, 5, 'counter', 'W');

  // Cozy dining tables & chairs
  place(5, 4, 'table', 'S');
  place(5, 3, 'chair', 'E'); // Valid: faces (5,4)
  place(5, 5, 'chair', 'W'); // Valid: faces (5,4)

  place(5, 8, 'table', 'S');
  place(4, 8, 'chair', 'S'); // Valid: faces (5,8)
  place(6, 8, 'chair', 'S'); // Intentionally mis-angled! Faces (7,8) -> shows "Needs Table" until rotated to 'N'

  return grid;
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
      reputation: 15,
    },
    activeMode: 'Cafe',
    wallSwatch: 'parchment_wainscot',
    wallCutaway: false,
    customizeOpen: false,
    selectedTool: {
      tab: 'furniture',
      itemId: 'chair',
      facing: 'S',
    },
    grid: createStarterGrid(),
    inventory: structuredClone(INVENTORY_ITEMS),
    recipes: structuredClone(RECIPES),
    pets: structuredClone(PETS_CATALOG),
    equippedPetId: 'sprout_cat',
    staff: structuredClone(INITIAL_STAFF),
    sparkles: [
      { id: 'sp_1', row: 6, col: 5 },
      { id: 'sp_2', row: 8, col: 7 },
    ],
    tasks: structuredClone(INITIAL_TASKS),
    mail: structuredClone(INITIAL_MAIL),
    stats: {
      dishesServed: 0,
      appliancesUpgraded: 0,
      sparklesCleaned: 0,
      jobsStarted: 0,
    },
    settings: {
      sfxEnabled: true,
      sfxVolume: 75,
      bgmEnabled: true,
      bgmVolume: 45,
    },
  };
}
