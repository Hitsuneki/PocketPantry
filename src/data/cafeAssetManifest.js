const THEME_FOLDERS = {
  cozy_cartoon: 'cozycartoon',
  fantasy: 'fantasy',
  celestial: 'celestial',
  oriental: 'oriental',
  pastel: 'pastel',
  japanese: 'japanese',
  medieval: 'medieval',
  whimsical: 'whimsical',
};

const FLOOR_FILES = {
  cozy_cartoon: [
    'Honey Boards swatch.svg',
    'Peach Checker swatch.svg',
    'Daisy Biscuit swatch.svg',
    'Toffee Edge swatch.svg',
  ],
  fantasy: [
    'Moss Cobble swatch.svg',
    'Fern Inlay swatch.svg',
    'Amethyst Slate swatch.svg',
    'Briar Border swatch.svg',
  ],
  celestial: [
    'Midnight Slate swatch.svg',
    'Gilt Orbit swatch.svg',
    'Astral Mosaic swatch.svg',
    'Moon Dial swatch.svg',
  ],
  oriental: [
    'Jade Glaze swatch.svg',
    'Cloud Porcelain swatch.svg',
    'Vermilion Brick swatch.svg',
    'Jade Lattice swatch.svg',
  ],
  pastel: [
    'Blush Checker swatch.svg',
    'Lace Trim swatch.svg',
    'Lilac Confetti swatch.svg',
    'Sugar Bow swatch.svg',
  ],
  japanese: [
    'Cedar Boards swatch.svg',
    'Rush Tatami swatch.svg',
    'Indigo Waves swatch.svg',
    'Tatami Binding swatch.svg',
  ],
  medieval: [
    'Tavern Oak swatch.svg',
    'Hewn Stone swatch.svg',
    'Iron Threshold swatch.svg',
    'Brass Seal swatch.svg',
  ],
  whimsical: [
    'Ivory Flagstone swatch.svg',
    'Windcrest swatch.svg',
    'Glacier Enamel swatch.svg',
    'Gilded Quartz swatch.svg',
  ],
};

const WALL_FILES = {
  cozy_cartoon: ['Honey Plaster_left.svg', 'Daisy Porthole_left.svg', 'Toffee Arch_left.svg', 'Biscuit Post_left.svg'],
  fantasy: ['Fern Plaster_left.svg', 'Amethyst Glass_left.svg', 'Willow Arch_left.svg', 'Briar Pier_left.svg'],
  celestial: ['Midnight Ashlar_left.svg', 'Star Lancet_left.svg', 'Moon Gate_left.svg', 'Gilt Pilaster_left.svg'],
  oriental: ['Jade Lacquer_left.svg', 'Cloud Lattice_left.svg', 'Moon Gate_left.svg', 'Glazed Post_left.svg'],
  pastel: ['Rose Wallpaper_left.svg', 'Ribbon Window_left.svg', 'Bonbon Arch_left.svg', 'Lace Pilaster_left.svg'],
  japanese: ['Washi & Cedar_left.svg', 'Shōji Window_left.svg', 'Cedar Portal_left.svg', 'Tokonoma Post_left.svg'],
  medieval: ['Tavern Timber_left.svg', 'Iron Lancet_left.svg', 'Inn Arch_left.svg', 'Oak Pier_left.svg'],
  whimsical: ['Ivory Ashlar_left.svg', 'Windcrest Glass_left.svg', 'Gilded Arch_left.svg', 'Quartz Pilaster_left.svg'],
};

const APPLIANCE_FILES = {
  oven: {
    cozy_cartoon: 'peachbun-oven',
    fantasy: 'morel-hearth',
    celestial: 'midnight-belfry',
    oriental: 'jade-eaves-kiln',
    pastel: 'ribbon-sugar-oven',
    japanese: 'indigo-kamado',
    medieval: 'bramblekeep-oven',
    whimsical: 'windcrest-oven',
  },
  coffee_machine: {
    cozy_cartoon: 'peachbun-espresso',
    fantasy: 'morel-pour-over',
    celestial: 'moonspire-brewer',
    oriental: 'jade-eaves-brewer',
    pastel: 'ribbonheart-espresso',
    japanese: 'indigo-slow-drip',
    medieval: 'copperkin-lever-brewer',
    whimsical: 'windcrest-brewer',
  },
  refrigerator: {
    cozy_cartoon: 'peachbun-cooler',
    fantasy: 'morelroot-chiller',
    celestial: 'moonkeep-cold-cabinet',
    oriental: 'jade-eaves-cooler',
    pastel: 'ribbonberry-fridge',
    japanese: 'indigo-cedar-icebox',
    medieval: 'ironbound-icebox',
    whimsical: 'windcrest-cryo-cabinet',
  },
};

const APPLIANCE_FOLDERS = {
  oven: ['appliance', 'oven'],
  coffee_machine: ['appliance', 'brewer'],
  refrigerator: ['storage', 'refrigerator'],
};

const FURNITURE_FILES = {
  table: {
    cozy_cartoon: 'peachbun-diner-table',
    fantasy: 'fernleaf-table',
    celestial: 'moonspire-table',
    oriental: 'jade-lattice-table',
    pastel: 'ribbonheart-tea-table',
    japanese: 'indigo-chabudai',
    medieval: 'tavern-trestle',
    whimsical: 'windcrest-bistro-table',
  },
  chair: {
    cozy_cartoon: 'peachdrop-chair',
    fantasy: 'fernback-chair',
    celestial: 'moonspire-chair',
    oriental: 'jade-lattice-chair',
    pastel: 'ribbonheart-chair',
    japanese: 'indigo-zaisu',
    medieval: 'tavern-ladderback',
    whimsical: 'windcrest-chair',
  },
  counter: {
    cozy_cartoon: 'peachbun-service-counter',
    fantasy: 'morel-root-counter',
    celestial: 'moonspire-service-bar',
    oriental: 'jade-fretwork-counter',
    pastel: 'ribbonheart-patisserie-counter',
    japanese: 'indigo-noren-counter',
    medieval: 'copperkin-tavern-bar',
    whimsical: 'windcrest-service-desk',
  },
  woven_basket: {
    cozy_cartoon: 'peachbun-picnic-basket',
    fantasy: 'morel-forager-basket',
    celestial: 'moonwake-offering-basket',
    oriental: 'jade-lantern-basket',
    pastel: 'ribbonberry-posy-basket',
    japanese: 'indigo-bamboo-basket',
    medieval: 'ironbark-market-basket',
    whimsical: 'windcrest-gathering-basket',
  },
  pantry_crate: {
    cozy_cartoon: 'peachbun-orchard-crate',
    fantasy: 'sporewood-crate',
    celestial: 'stargilt-reliquary-crate',
    oriental: 'jade-cloud-crate',
    pastel: 'ribbonberry-hamper',
    japanese: 'indigo-market-crate',
    medieval: 'ironbound-pantry-crate',
    whimsical: 'windcrest-courier-crate',
  },
};

const SPECIAL_EDITION_FILES = {
  oven: { cozy_brick_oven: 'mintdrop-oven' },
  coffee_machine: { cozy_mintdrop_coffee_machine: 'mintdrop-espresso' },
  counter: { cozy_mintdrop_counter: 'mintdrop-diner-counter' },
  table: { cozy_peachdrop_table: 'peachdrop-diner-table' },
};

const FURNITURE_FOLDERS = {
  table: ['furniture', 'table'],
  chair: ['furniture', 'chair'],
  counter: ['counter'],
  woven_basket: ['storage', 'basket'],
  pantry_crate: ['storage', 'crate'],
};

const ICON_FILES = {
  'bgm-on': ['Audio', 'BGM · Full glyph.svg'],
  'bgm-off': ['Audio', 'BGM · Muted glyph.svg'],
  'sfx-on': ['Audio', 'SFX · Full glyph.svg'],
  'sfx-off': ['Audio', 'SFX · Muted glyph.svg'],
  appliance: ['Café interiors', 'Appliance glyph.svg'],
  'coffee-brewer': ['Café interiors', 'Coffee brewer glyph.svg'],
  customize: ['Café interiors', 'Customize glyph.svg'],
  floor: ['Café interiors', 'Floor glyph.svg'],
  oven: ['Café interiors', 'Oven glyph.svg'],
  wall: ['Café interiors', 'Wall glyph.svg'],
  cafe: ['Daily life', 'Café glyph.svg'],
  cook: ['Daily life', 'Cook glyph.svg'],
  forage: ['Daily life', 'Forage glyph.svg'],
  mail: ['Daily life', 'Mail glyph.svg'],
  market: ['Daily life', 'Market glyph.svg'],
  pet: ['Daily life', 'Pet glyph.svg'],
  gold: ['Inventory & progress', 'Gold glyph.svg'],
  ingredients: ['Inventory & progress', 'Ingredients glyph.svg'],
  recipes: ['Inventory & progress', 'Recipes glyph.svg'],
  reputation: ['Inventory & progress', 'Reputation glyph.svg'],
  runes: ['Inventory & progress', 'Runes glyph.svg'],
  stash: ['Inventory & progress', 'Stash glyph.svg'],
  tasks: ['Inventory & progress', 'Tasks glyph.svg'],
  back: ['Navigation & staff', 'Back glyph.svg'],
  logout: ['Navigation & staff', 'Log out glyph.svg'],
  reset: ['Navigation & staff', 'Reset glyph.svg'],
  settings: ['Navigation & staff', 'Settings glyph.svg'],
  staff: ['Navigation & staff', 'Staff glyph.svg'],
  'staff-management': ['Navigation & staff', 'Staff management glyph.svg'],
};

const ASSET_DIRECTIONS = {
  N: 'north',
  W: 'west',
  E: 'east',
  S: 'south',
};

function publicAssetUrl(...segments) {
  return `/${segments.map((segment) => encodeURIComponent(segment).replace(/%26/gi, '&')).join('/')}`;
}

export function getFloorAssetUrl(themeId, variantIndex) {
  const file = FLOOR_FILES[themeId]?.[variantIndex];
  if (!file) return null;
  const themeFolder = THEME_FOLDERS[themeId];
  const nestedFolder = themeId === 'pastel' ? 'Pastel' : null;
  return publicAssetUrl('cafe', 'floor', themeFolder, ...(nestedFolder ? [nestedFolder] : []), file);
}

export function getFloorAssetName(themeId, variantIndex) {
  const file = FLOOR_FILES[themeId]?.[variantIndex];
  return file?.replace(/ swatch\.svg$/i, '') || null;
}

export function getIconAssetUrl(iconId) {
  const file = ICON_FILES[iconId];
  return file ? publicAssetUrl('icons', ...file) : null;
}

export function getWallAssetUrl(themeId, variantIndex, side = 'left') {
  const file = WALL_FILES[themeId]?.[variantIndex];
  if (!file) return null;
  const themeFolder = THEME_FOLDERS[themeId];
  const nestedFolder = themeId === 'pastel' ? 'Pastel' : null;
  const sourceName = file.replace('_left.svg', `_${side}.svg`);
  return publicAssetUrl('cafe', 'wall', themeFolder, ...(nestedFolder ? [nestedFolder] : []), sourceName);
}

export function getApplianceAssetUrl(baseType, themeId, facing = 'S', variantId = null) {
  const assetFolders = APPLIANCE_FOLDERS[baseType];
  const selectedTheme = THEME_FOLDERS[themeId] ? themeId : 'cozy_cartoon';
  const fileBase =
    (selectedTheme === 'cozy_cartoon' && SPECIAL_EDITION_FILES[baseType]?.[variantId]) ||
    APPLIANCE_FILES[baseType]?.[selectedTheme];
  if (!fileBase || !assetFolders) return null;

  const direction = ASSET_DIRECTIONS[facing] || ASSET_DIRECTIONS.S;
  const filename = `${fileBase}_${direction}.svg`;
  const themeFolder = THEME_FOLDERS[selectedTheme];
  return publicAssetUrl('placeables', ...assetFolders, themeFolder, filename);
}

export function getFurnitureAssetUrl(baseType, themeId, facing = 'S', variantId = null) {
  const assetFolders = FURNITURE_FOLDERS[baseType];
  const selectedTheme = THEME_FOLDERS[themeId] ? themeId : 'cozy_cartoon';
  const fileBase =
    (selectedTheme === 'cozy_cartoon' && SPECIAL_EDITION_FILES[baseType]?.[variantId]) ||
    FURNITURE_FILES[baseType]?.[selectedTheme];
  if (!fileBase || !assetFolders) return null;
  const direction = ASSET_DIRECTIONS[facing] || ASSET_DIRECTIONS.S;
  return publicAssetUrl('placeables', ...assetFolders, THEME_FOLDERS[selectedTheme], `${fileBase}_${direction}.svg`);
}

export const STAIN_TEXTURES = [
  'Stain artwork.svg',
  'Stain artwork-1.svg',
  'Stain artwork-2.svg',
  'Stain artwork-3.svg',
].map((name) => publicAssetUrl('cafe', 'stain', name));

export function getStainAssetUrl(variantIndex = 0) {
  const idx = Math.abs(Number(variantIndex) || 0) % STAIN_TEXTURES.length;
  return STAIN_TEXTURES[idx];
}

export const STAFF_TEXTURES = {
  Maid: publicAssetUrl('cafe', 'staffs', 'The maid.svg'),
  Chef: publicAssetUrl('cafe', 'staffs', 'The chef.svg'),
};

export function getStaffAssetUrl(role) {
  return STAFF_TEXTURES[role] || null;
}
