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
  stove: {
    cozy_cartoon: 'peachbun-stove',
    fantasy: 'morelroot-stove',
    celestial: 'midnight-belfry-stove',
    oriental: 'jade-eaves-stove',
    pastel: 'ribbon-sugar-stove',
    japanese: 'indigo-kamado-stove',
    medieval: 'bramblekeep-stove',
    whimsical: 'windcrest-stove',
  },
  microwave: {
    cozy_cartoon: 'peachbun-microwave',
    fantasy: 'morelroot-microwave',
    celestial: 'midnight-belfry-microwave',
    oriental: 'jade-eaves-microwave',
    pastel: 'ribbon-sugar-microwave',
    japanese: 'indigo-kamado-microwave',
    medieval: 'bramblekeep-microwave',
    whimsical: 'windcrest-microwave',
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
  stove: ['appliance', 'stove'],
  microwave: ['appliance', 'microwave'],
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
  stove: { cozy_mintdrop_stove: 'mintdrop-stove' },
  microwave: { cozy_mintdrop_microwave: 'mintdrop-microwave' },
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
  gold: ['currency & stats', 'Gold.svg'],
  ingredients: ['Inventory & progress', 'Ingredients glyph.svg'],
  recipes: ['Inventory & progress', 'Recipes glyph.svg'],
  reputation: ['currency & stats', 'Reputation.svg'],
  xp: ['currency & stats', 'Xp.svg'],
  'profile-frame': ['currency & stats', 'Profile frame.svg'],
  runes: ['Inventory & progress', 'Runes glyph.svg'],
  stash: ['Inventory & progress', 'Stash glyph.svg'],
  tasks: ['Inventory & progress', 'Tasks glyph.svg'],
  back: ['Navigation & staff', 'Back glyph.svg'],
  logout: ['Navigation & staff', 'Log out glyph.svg'],
  reset: ['Navigation & staff', 'Reset glyph.svg'],
  settings: ['Navigation & staff', 'Settings glyph.svg'],
  staff: ['Navigation & staff', 'Staff glyph.svg'],
  'staff-management': ['Navigation & staff', 'Staff management glyph.svg'],
  'topbar-back': ['top-bar & global controls', 'icon_back.svg'],
  'topbar-arrow-left': ['top-bar & global controls', 'icon_arrow_left.svg'],
  'topbar-arrow-right': ['top-bar & global controls', 'icon_arrow_right.svg'],
  'topbar-close': ['top-bar & global controls', 'icon_close.svg'],
  'topbar-help': ['top-bar & global controls', 'icon_help.svg'],
  'topbar-logout': ['top-bar & global controls', 'icon_logout.svg'],
  'topbar-mail': ['top-bar & global controls', 'icon_mail.svg'],
  'topbar-music': ['top-bar & global controls', 'icon_music.svg'],
  'topbar-settings': ['top-bar & global controls', 'icon_settings.svg'],
  'topbar-sfx': ['top-bar & global controls', 'icon_sfx.svg'],
  'customize-floor': ['Customization Category', 'Vector artwork.svg'],
  'customize-structure': ['Customization Category', 'Vector artwork-1.svg'],
  'customize-furniture': ['Customization Category', 'Vector artwork-2.svg'],
  'customize-appliances': ['Customization Category', 'Vector artwork-3.svg'],
  'customize-staff': ['Customization Category', 'Vector artwork-4.svg'],
  'customize-pets': ['Customization Category', 'Vector artwork-5.svg'],
  'utility-refresh': ['Drawer & Postbox utilities', 'Vector artwork-1.svg'],
  'utility-back': ['Drawer & Postbox utilities', 'Vector artwork-2.svg'],
  'utility-filter': ['Drawer & Postbox utilities', 'Vector artwork-3.svg'],
  'utility-search': ['Drawer & Postbox utilities', 'Vector artwork-4.svg'],
  'utility-trash': ['Drawer & Postbox utilities', 'Vector artwork-5.svg'],
  'utility-download': ['Drawer & Postbox utilities', 'Vector artwork-6.svg'],
  'utility-visibility': ['Drawer & Postbox utilities', 'Vector artwork.svg'],
  'mode-garden': ['Gameplay Mode Switchers', 'Vector artwork-1.svg'],
  'mode-bake': ['Gameplay Mode Switchers', 'Vector artwork-2.svg'],
  'mode-cook': ['Gameplay Mode Switchers', 'Vector artwork-3.svg'],
  'mode-cauldron': ['Gameplay Mode Switchers', 'Vector artwork-4.svg'],
  'mode-runes': ['Gameplay Mode Switchers', 'Vector artwork-5.svg'],
  'mode-cafe': ['Gameplay Mode Switchers', 'Vector artwork.svg'],
  'hud-index': ['persistent HUD buttons', 'Vector artwork-1.svg'],
  'hud-pantry': ['persistent HUD buttons', 'Vector artwork-2.svg'],
  'hud-customize': ['persistent HUD buttons', 'Vector artwork-3.svg'],
  'hud-tasks': ['persistent HUD buttons', 'Vector artwork.svg'],
  'effect-pie-mark': ['effects & ui symbols', 'auth_pie_mark.svg'],
  'effect-pollinator-bee': ['effects & ui symbols', 'pollinator_bee.svg'],
  'effect-pollinator-butterfly': ['effects & ui symbols', 'pollinator_butterfly.svg'],
  'effect-cold': ['effects & ui symbols', 'status_cold.svg'],
  'effect-fertilizer': ['effects & ui symbols', 'status_fertilizer.svg'],
  'effect-heart': ['effects & ui symbols', 'status_heart.svg'],
  'effect-leaf': ['effects & ui symbols', 'status_leaf.svg'],
  'effect-sparkle': ['effects & ui symbols', 'status_sparkle.svg'],
};

const CROP_FILES = {
  honeyberry: 'honeyberry.svg',
  golden_wheat: 'cloud_wheat.svg',
  sunstone_fruit: 'sunstone_fruit.svg',
  bramble_fig: 'bramble_fig.svg',
  starlight_mint: 'starlight_mint.svg',
  ember_thyme: 'ember_thyme.svg',
  whisper_sage: 'whisper_sage.svg',
  starflower: 'starflower.svg',
  whisper_lavender: 'whispering_lavender.svg',
  frost_petal: 'frost_petal_blossom.svg',
  mooncap: 'mooncap_mushroom.svg',
  glowcap_mushroom: 'glow_cap_mushroom.svg',
  velvet_morel: 'velvet_morel.svg',
};

const SEED_FILES = {
  seed_honeyberry: 'honeyberry_sprout.svg',
  seed_wheat: 'cloud_wheat_seed.svg',
  seed_mint: 'starlight_mint_cutting.svg',
  seed_ember_thyme: 'ember_thyme_sprig.svg',
  seed_mooncap: 'mooncap_spore.svg',
  seed_starflower: 'starflower_bulb.svg',
  seed_sunstone: 'sunstone_pip.svg',
  seed_glowcap: 'glow_cap_spore.svg',
  seed_lavender: 'lavender_slip.svg',
  seed_whisper_sage: 'whisper_sage_leaf.svg',
  seed_bramble_fig: 'bramble_fig_cut.svg',
  seed_frost_petal: 'frost_petal_seed.svg',
  seed_velvet_morel: 'velvet_morel_spore.svg',
};

const GARDEN_TOOL_FILES = {
  scythe: 'Tool artwork.svg',
  rake: 'Tool artwork-1.svg',
  hoe: 'Tool artwork-2.svg',
  watering_can: 'Tool artwork-3.svg',
  harvest: 'Tool artwork-4.svg',
  seeds: 'Tool artwork-5.svg',
  fertilizer: 'Tool artwork-6.svg',
};

const INGREDIENT_FILES = {
  whisper_oats: 'whisper_mill_oats.svg',
  moon_rice: 'arborio_moon_rice.svg',
  butter_pat: 'dewdrop_butter.svg',
  oat_milk: 'velvet_oat_cream.svg',
  clover_cheese: 'clover_aged_cheese.svg',
  cinnamon_sugar: 'cinnamon_spark.svg',
  amber_honey: 'amber_sun_honey.svg',
  dewdrop_sugar: 'dewdrop_sugar.svg',
  dragon_pepper: 'ember_pod_pepper.svg',
  roasted_beans: 'roasted_moon_beans.svg',
  starlight_essence: 'bottled_starlight.svg',
  moondust_salt: 'moondust_salt.svg',
  grass_clippings: 'wild_grass_clippings.svg',
  mossy_pebble: 'mossy_pebbles.svg',
  rich_loam_fertilizer: 'rich_loam_fertilizer.svg',
  star_dust_fertilizer: 'star_dust_fertilizer.svg',
};

const RUNE_FILES = {
  rune_hearth: 'rune_of_gentle_flame.svg',
  rune_verdant: 'verdant_dew_rune.svg',
  rune_breeze: 'zephyr_whisk_rune.svg',
  rune_cinder_whisk: 'cinder_whisk_rune.svg',
  rune_bloomcraft: 'briar_bloom_rune.svg',
  rune_tide_whisper: 'tide_whisper_rune.svg',
  rune_starfall: 'rune_of_starfall.svg',
  rune_solstice: 'solstice_hearth_rune.svg',
  rune_wild_glade: 'glade_whisper_rune.svg',
};

const RECIPE_FILES = {
  honeyberry_tart: ['bakes', 'Honeyberry sun tart.svg'],
  moonberry_galette: ['bakes', 'Moonberry galette.svg'],
  golden_croissant: ['bakes', 'Whisper puff croissant.svg'],
  frost_petal_millefeuille: ['bakes', 'Frost petal mille feuille.svg'],
  cinnamon_brioche: ['bakes', 'Cinnamon cloud brioche.svg'],
  oat_honey_boule: ['bakes', 'Sun honey oat boule.svg'],
  velvet_mug_cake: ['bakes', 'Velvet bean mug cake.svg'],
  warm_berry_crumble: ['bakes', 'Sunstone berry crumble.svg'],
  cinnamon_toast_bites: ['bakes', 'Whisper toast bites.svg'],
  dragon_breath_goulash: ['dishes', 'Dragon breath goulash.svg'],
  velvet_morel_chowder: ['dishes', 'Velvet morel chowder.svg'],
  truffle_toadstool_risotto: ['dishes', 'Truffle toadstool risotto.svg'],
  bramble_herb_skillet: ['dishes', 'Bramble herb skillet.svg'],
  sunstone_harvest_bowl: ['dishes', 'Sunstone harvest bowl.svg'],
  mooncap_grain_porridge: ['dishes', 'Mooncap hearth porridge.svg'],
  woodland_fondue_pot: ['dishes', 'Foragers fondue feast.svg'],
  starflower_glaze_medley: ['dishes', 'Starflower hearth medley.svg'],
  starlight_espresso: ['brews', 'starlight_espresso.svg'],
  amber_honey_espresso: ['brews', 'amber_honey_roast.svg'],
  lavender_cloud_latte: ['brews', 'lavender_cloud_latte.svg'],
  sunlit_oat_latte: ['brews', 'sunlit_oat_latte.svg'],
  starlight_mint_mocha: ['brews', 'starlight_mint_mocha.svg'],
  moonlit_starflower_tea: ['brews', 'twilight_starflower_infusion.svg'],
  dewdrop_blossom_nectar: ['brews', 'dewdrop_blossom_nectar.svg'],
  sunstone_amber_elixir: ['brews', 'sunstone_citrus_cordial.svg'],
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

export function getGameArtAssetUrl(type, id) {
  if (type === 'crop' && CROP_FILES[id]) {
    return publicAssetUrl('garden', 'crops', CROP_FILES[id]);
  }
  if (type === 'seed' && SEED_FILES[id]) {
    return publicAssetUrl('garden', 'seeds', SEED_FILES[id]);
  }
  if (type === 'tool' && GARDEN_TOOL_FILES[id]) {
    return publicAssetUrl('garden', 'tools', GARDEN_TOOL_FILES[id]);
  }
  if (type === 'ingredient' && INGREDIENT_FILES[id]) {
    return publicAssetUrl('cafe', 'ingredients', INGREDIENT_FILES[id]);
  }
  if (type === 'ingredient' && CROP_FILES[id]) {
    return publicAssetUrl('garden', 'crops', CROP_FILES[id]);
  }
  if (type === 'rune' && RUNE_FILES[id]) {
    return publicAssetUrl('icons', 'runes', RUNE_FILES[id]);
  }
  if (type === 'recipe' && RECIPE_FILES[id]) {
    return publicAssetUrl('cafe', ...RECIPE_FILES[id]);
  }
  return null;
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
  Cashier: publicAssetUrl('cafe', 'staffs', 'The Cashier.svg'),
  Chef: publicAssetUrl('cafe', 'staffs', 'The chef.svg'),
};

const STAFF_MEMBER_TEXTURES = {
  staff_maple: publicAssetUrl('cafe', 'staffs', 'ManhattanCafe.svg'),
};

export function getStaffAssetUrl(role, staffId) {
  return STAFF_MEMBER_TEXTURES[staffId] || STAFF_TEXTURES[role] || null;
}

export function getCustomerAssetUrl(critterId) {
  if (critterId === 'squirrel') {
    return publicAssetUrl('cafe', 'staffs', 'Haru Urara.svg');
  }
  if (critterId === 'doe' || critterId === 'hedgehog') {
    return publicAssetUrl('cafe', 'staffs', 'Admire vega.svg');
  }
  if (critterId === 'fox' || critterId === 'still_in_love') {
    return publicAssetUrl('cafe', 'staffs', 'StillInLove.svg');
  }
  if (critterId === 'owl' || critterId === 'oguri_cap') {
    return publicAssetUrl('cafe', 'staffs', 'OguriCap.svg');
  }
  return null;
}
