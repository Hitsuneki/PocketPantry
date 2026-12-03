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
  cozy_cartoon: {
    oven: 'mintdrop-oven',
    coffee_machine: 'mintdrop-espresso',
  },
  fantasy: {
    oven: 'morel-hearth',
    coffee_machine: 'morel-pour-over',
  },
  celestial: {
    oven: 'midnight-belfry',
    coffee_machine: 'moonspire-brewer',
  },
  oriental: {
    oven: 'jade-eaves-kiln',
    coffee_machine: 'jade-eaves-brewer',
  },
  pastel: {
    oven: 'ribbon-sugar-oven',
    coffee_machine: 'ribbonheart-espresso',
  },
  japanese: {
    oven: 'indigo-kamado',
    coffee_machine: 'indigo-slow-drip',
  },
  medieval: {
    oven: 'bramblekeep-oven',
    coffee_machine: 'copperkin-lever-brewer',
  },
  whimsical: {
    oven: 'windcrest-oven',
    coffee_machine: 'windcrest-brewer',
  },
};

const TABLE_FILES = {
  cozy_cartoon: 'peachdrop-diner-table',
  fantasy: 'fernleaf-table',
  celestial: 'moonspire-table',
  oriental: 'jade-lattice-table',
  pastel: 'ribbonheart-tea-table',
  japanese: 'indigo-chabudai',
  medieval: 'tavern-trestle',
  whimsical: 'windcrest-bistro-table',
};

const DIRECTIONS = {
  N: 'north',
  E: 'east',
  S: 'south',
  W: 'west',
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

export function getWallAssetUrl(themeId, variantIndex, side = 'left') {
  const file = WALL_FILES[themeId]?.[variantIndex];
  if (!file) return null;
  const themeFolder = THEME_FOLDERS[themeId];
  const nestedFolder = themeId === 'pastel' ? 'Pastel' : null;
  const sourceName = file.replace('_left.svg', `_${side}.svg`);
  return publicAssetUrl('cafe', 'wall', themeFolder, ...(nestedFolder ? [nestedFolder] : []), sourceName);
}

export function getApplianceAssetUrl(baseType, themeId, facing = 'S') {
  const selectedTheme = APPLIANCE_FILES[themeId] ? themeId : 'cozy_cartoon';
  const fileBase = APPLIANCE_FILES[selectedTheme]?.[baseType];
  if (!fileBase) return null;

  const direction = DIRECTIONS[facing] || DIRECTIONS.S;
  const folder = baseType === 'coffee_machine' ? 'brewer' : baseType;
  const filename = `${fileBase}_${direction}.svg`;
  const themeFolder = THEME_FOLDERS[selectedTheme];

  if (selectedTheme === 'pastel' && baseType === 'oven' && facing === 'N') {
    return publicAssetUrl('appliance', folder, themeFolder, `${fileBase}_south.svg`);
  }
  if (selectedTheme === 'fantasy' && baseType === 'oven' && facing === 'N') {
    return publicAssetUrl('appliance', folder, themeFolder, `${fileBase}_south.svg`);
  }
  return publicAssetUrl('appliance', folder, themeFolder, filename);
}

export function getFurnitureAssetUrl(baseType, themeId, facing = 'S') {
  if (baseType !== 'table') return null;
  const fileBase = TABLE_FILES[themeId];
  if (!fileBase) return null;
  const direction = DIRECTIONS[facing] || DIRECTIONS.S;
  return publicAssetUrl('furniture', 'table', `${fileBase}_${direction}.svg`);
}
