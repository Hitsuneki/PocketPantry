import {
  getFloorAssetName,
  getFloorAssetUrl,
  getWallAssetUrl,
} from './cafeAssetManifest';

export const CAFE_BACKGROUND = {
  id: 'bg2',
  name: 'Meadow Terrace',
  imageUrl: '/cafe/bg/bg2.jpeg',
  // Pixel-locked to the 12x12 floor diamond: (16,417) -> (520,165) -> (1024,417) -> (520,669)
  width: 2477,
  height: 1356,
  left: -719,
  top: -409,
};

export const CUSTOMIZATION_THEMES = [
  {
    id: 'cozy_cartoon',
    name: 'Cozy Cartoon',
    filter: '',
    wall: { top: '#FEF3C7', bottom: '#D97706', trim: '#78350F', accent: '#FDE68A' },
    floor: { light: '#FDE68A', mid: '#F59E0B', dark: '#D97706', grout: '#B45309' },
  },
  {
    id: 'fantasy',
    name: 'Fantasy',
    filter: 'hue-rotate(18deg) saturate(1.12)',
    wall: { top: '#EDE9FE', bottom: '#7C3AED', trim: '#4C1D95', accent: '#C4B5FD' },
    floor: { light: '#DDD6FE', mid: '#A78BFA', dark: '#7C3AED', grout: '#5B21B6' },
  },
  {
    id: 'celestial',
    name: 'Celestial',
    filter: 'hue-rotate(205deg) saturate(0.9)',
    wall: { top: '#E0F2FE', bottom: '#4F46E5', trim: '#312E81', accent: '#A5F3FC' },
    floor: { light: '#DBEAFE', mid: '#818CF8', dark: '#4338CA', grout: '#312E81' },
  },
  {
    id: 'oriental',
    name: 'Oriental',
    filter: 'hue-rotate(330deg) saturate(1.2)',
    wall: { top: '#FEE2E2', bottom: '#B91C1C', trim: '#7F1D1D', accent: '#FCD34D' },
    floor: { light: '#FECACA', mid: '#EF4444', dark: '#B91C1C', grout: '#7F1D1D' },
  },
  {
    id: 'pastel',
    name: 'Pastel',
    filter: 'saturate(0.66) brightness(1.12)',
    wall: { top: '#FCE7F3', bottom: '#F9A8D4', trim: '#9D5C7A', accent: '#FBCFE8' },
    floor: { light: '#FCE7F3', mid: '#F9A8D4', dark: '#DB8CB4', grout: '#A65D83' },
  },
  {
    id: 'japanese',
    name: 'Japanese',
    filter: 'sepia(0.2) saturate(0.85)',
    wall: { top: '#F5F5DC', bottom: '#87966B', trim: '#4A5942', accent: '#D6B98C' },
    floor: { light: '#E8E2CD', mid: '#B8A88A', dark: '#8E7657', grout: '#62513D' },
  },
  {
    id: 'medieval',
    name: 'Medieval',
    filter: 'sepia(0.35) saturate(1.1)',
    wall: { top: '#D6C5A3', bottom: '#786044', trim: '#443321', accent: '#B68D40' },
    floor: { light: '#CDBB9D', mid: '#A58B65', dark: '#72583C', grout: '#4B3929' },
  },
  {
    id: 'whimsical',
    name: 'Whimsical',
    filter: 'hue-rotate(80deg) saturate(0.85)',
    wall: { top: '#DCFCE7', bottom: '#65A30D', trim: '#365314', accent: '#F0ABFC' },
    floor: { light: '#D9F99D', mid: '#A3E635', dark: '#65A30D', grout: '#3F6212' },
  },
];

const floorPatterns = [
  { id: 'plank', name: 'Plank' },
  { id: 'checker', name: 'Checker' },
  { id: 'stone', name: 'Stone' },
  { id: 'mosaic', name: 'Mosaic' },
];

const cozyFloors = [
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
].map((swatch, index) => ({
  ...swatch,
  name: getFloorAssetName('cozy_cartoon', index) || swatch.name,
  theme_id: 'cozy_cartoon',
  variant_id: `cozy_floor_${index + 1}`,
  assetUrl: getFloorAssetUrl('cozy_cartoon', index),
}));

export const FLOOR_SWATCHES = [
  ...cozyFloors,
  ...CUSTOMIZATION_THEMES.filter((theme) => theme.id !== 'cozy_cartoon').flatMap((theme) =>
    floorPatterns.map((pattern, index) => ({
      id: `${theme.id}_${pattern.id}`,
      light: theme.floor.light,
      mid: index % 2 === 0 ? theme.floor.mid : theme.floor.light,
      dark: theme.floor.dark,
      grout: theme.floor.grout,
      pattern: pattern.id === 'mosaic' ? 'stone' : pattern.id,
      name: getFloorAssetName(theme.id, index) || `${theme.name} ${pattern.name}`,
      theme_id: theme.id,
      variant_id: `${theme.id}_floor_${index + 1}`,
      assetUrl: getFloorAssetUrl(theme.id, index),
    }))
  ),
];

const wallVariants = [
  { id: 'full_wall', name: 'Full Wall' },
  { id: 'window', name: 'Window Wall' },
  { id: 'door', name: 'Door Wall' },
  { id: 'pillar', name: 'Pillar / Corner Post' },
];

const cozyWalls = [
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
].map((swatch, index) => ({
  ...swatch,
  name: `Cozy Cartoon ${wallVariants[index].name}`,
  theme_id: 'cozy_cartoon',
  variant_id: wallVariants[index].id,
  assetUrl: getWallAssetUrl('cozy_cartoon', index),
}));

export const WALL_SWATCHES = [
  ...cozyWalls,
  ...CUSTOMIZATION_THEMES.filter((theme) => theme.id !== 'cozy_cartoon').flatMap((theme) =>
    wallVariants.map((variant) => ({
      id: `${theme.id}_${variant.id}`,
      name: `${theme.name} ${variant.name}`,
      ...theme.wall,
      theme_id: theme.id,
      variant_id: variant.id,
      assetUrl: getWallAssetUrl(theme.id, wallVariants.indexOf(variant)),
    }))
  ),
];

const PLACEABLE_NAMES = {
  table: 'Table',
  chair: 'Chair',
  counter: 'Counter',
  woven_basket: 'Woven Basket',
  pantry_crate: 'Pantry Crate',
};

const themedFurniture = CUSTOMIZATION_THEMES.flatMap((theme) =>
  [
    { baseType: 'table', category: 'tables' },
    { baseType: 'chair', category: 'chairs' },
    { baseType: 'counter', category: 'counters_storage' },
    { baseType: 'woven_basket', category: 'counters_storage' },
    { baseType: 'pantry_crate', category: 'counters_storage' },
  ].map(({ baseType, category }) => ({
    id: `${baseType}_${theme.id}`,
    name: `${theme.name} ${PLACEABLE_NAMES[baseType]}`,
    category,
    baseType,
    theme_id: theme.id,
    variant_id: `${baseType}_${theme.id}`,
  }))
);

const STOVE_THEME_NAMES = {
  cozy_cartoon: 'Warmhearth Cast-Iron Stove',
  fantasy: 'Elderflame Herb Stove',
  celestial: 'Astral Brass Range',
  oriental: 'Silk-Wok Hearth Stove',
  pastel: 'Macaron Cream Range',
  japanese: 'Hinoki Hibachi Stove',
  medieval: 'Blacksmith Iron Range',
  whimsical: 'Cottage Hearth & Kettle',
};

const applianceNames = {
  oven: { name: 'Oven', category: 'appliances' },
  stove: { name: 'Hearth Stove', category: 'appliances' },
  coffee_machine: { name: 'Coffee Machine', category: 'appliances' },
  microwave: { name: 'Microwave', category: 'appliances' },
  refrigerator: { name: 'Refrigerator', category: 'counters_storage' },
};

const themedAppliances = CUSTOMIZATION_THEMES.flatMap((theme) =>
  Object.entries(applianceNames).flatMap(([baseType, { name, category }]) => {
    const resolvedName = baseType === 'stove' && STOVE_THEME_NAMES[theme.id]
      ? STOVE_THEME_NAMES[theme.id]
      : `${theme.name} ${name}`;
    const item = {
      id: `${theme.id}_${baseType}`,
      name: resolvedName,
      category,
      baseType,
      theme_id: theme.id,
      variant_id: `${theme.id}_${baseType}`,
    };
    if (theme.id !== 'cozy_cartoon') return [item];
    if (baseType === 'oven') {
      return [
        {
          ...item,
          id: 'cozy_hearth_oven',
          name: 'Cozy Hearth Oven',
          variant_id: 'cozy_hearth_oven',
        },
        {
          ...item,
          id: 'cozy_brick_oven',
          name: 'Mintdrop Oven',
          variant_id: 'cozy_brick_oven',
        },
      ];
    }
    if (baseType === 'coffee_machine') {
      return [
        item,
        {
          ...item,
          id: 'cozy_mintdrop_coffee_machine',
          name: 'Mintdrop Espresso Machine',
          variant_id: 'cozy_mintdrop_coffee_machine',
        },
      ];
    }
    if (baseType === 'stove' || baseType === 'microwave') {
      const variantId = `cozy_mintdrop_${baseType}`;
      const applianceName = baseType === 'stove' ? 'Stove' : 'Microwave';
      return [
        item,
        {
          ...item,
          id: variantId,
          name: `Mintdrop ${applianceName}`,
          variant_id: variantId,
        },
      ];
    }
    return [item];
  })
);

export const THEMED_PLACEABLE_ITEMS = [
  ...themedFurniture,
  ...themedAppliances,
  {
    id: 'cozy_mintdrop_counter',
    name: 'Mintdrop Diner Counter',
    category: 'counters_storage',
    baseType: 'counter',
    theme_id: 'cozy_cartoon',
    variant_id: 'cozy_mintdrop_counter',
  },
  {
    id: 'cozy_peachdrop_table',
    name: 'Peachdrop Diner Table',
    category: 'tables',
    baseType: 'table',
    theme_id: 'cozy_cartoon',
    variant_id: 'cozy_peachdrop_table',
  },
];

export const CUSTOMIZATION_CATALOG_COUNTS = {
  floors: FLOOR_SWATCHES.length,
  walls: WALL_SWATCHES.length,
  tables: THEMED_PLACEABLE_ITEMS.filter((item) => item.category === 'tables').length,
  chairs: THEMED_PLACEABLE_ITEMS.filter((item) => item.category === 'chairs').length,
  appliances: THEMED_PLACEABLE_ITEMS.filter((item) => item.category === 'appliances').length,
};
