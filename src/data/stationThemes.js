/**
 * Centralized metadata & design tokens for all 4 Pocket Pantry workstations.
 * Palette anchors:
 *  - Canvas: Warm oat-cream (#F2EDE0)
 *  - Cards:  Soft ivory (#FAF6EC)
 *  - Ink:    Espresso-brown (#3E3126)
 *  - Labels: Muted taupe (#8C7D6B)
 */

export const STATION_THEMES = {
  bake: {
    id: 'bake',
    wing: 'kitchen',
    title: 'Patisserie Bakery Hearth',
    subtitle: 'Oven',
    badgeIconName: 'oven',
    drawerTitle: 'Pantry & Crops',
    actionLabel: 'Bake',
    craftingTitle: 'Baking in the Hearth',
    slotCount: 4,
    minRequired: 2,
    slotLabels: ['Core 1', 'Core 2', 'Extra 3', 'Extra 4'],
    unlockLevel: 1,
    backdropClass: 'bg-cozy-kitchen',
    leftPetId: 'cinnamon_bun',
    rightCritterId: 'fox',
    tutorialActionTarget: 'station-bake-action',
    tutorialDrawerTarget: 'station-bake-drawer',
    tutorialIngredientPrefix: 'bake-ingredient-',
    edgeArrow: {
      direction: 'right',
      label: 'COOK',
      targetSubView: 'cook',
      wing: 'kitchen',
      iconType: 'game',
      iconName: 'cook',
      unlockLevel: 5,
      lockedMessage: 'Cook station unlocks at level 5.',
      tutorialTarget: 'edge-arrow-cook',
      ariaLabel: 'Switch to Cook Stove Station',
    },
    accent: {
      primary: '#C86D51', // Terracotta
      secondary: '#F5C754', // Honey
      primarySoft: 'rgba(200, 109, 81, 0.14)',
      secondarySoft: 'rgba(245, 199, 84, 0.24)',
      ring: '#C86D51',
      buttonBg: '#C86D51',
      buttonText: '#FAF6EC',
      chipBg: '#F9E7D2',
      chipText: '#7D3D2A',
      progressGradient: 'linear-gradient(90deg, #C86D51 0%, #F5C754 100%)',
      stageGlow:
        'radial-gradient(circle at 42% 48%, rgba(245, 199, 84, 0.24) 0%, rgba(200, 109, 81, 0.12) 38%, transparent 70%)',
      pedestalTint: 'rgba(250, 246, 236, 0.94)',
      shadowTint: 'rgba(125, 61, 42, 0.2)',
    },
    loadingMessages: [
      'Preheating the hearth...',
      'Folding in golden butter...',
      'Checking the rising crust...',
      'Dusting with warm sweetness...',
    ],
  },

  cook: {
    id: 'cook',
    wing: 'kitchen',
    title: 'Hearthcraft Savory Range',
    subtitle: 'Stove',
    badgeIconName: 'cook',
    drawerTitle: 'Pantry & Crops',
    actionLabel: 'Cook',
    craftingTitle: 'Simmering on the Range',
    slotCount: 4,
    minRequired: 2,
    slotLabels: ['Base 1', 'Base 2', 'Season 3', 'Finish 4'],
    unlockLevel: 5,
    backdropClass: 'bg-cozy-kitchen',
    leftPetId: 'sprout_cat',
    rightCritterId: 'fox',
    edgeArrow: {
      direction: 'left',
      label: 'BAKE',
      targetSubView: 'bake',
      wing: 'kitchen',
      iconType: 'game',
      iconName: 'oven',
      unlockLevel: 1,
      ariaLabel: 'Back to Bake Oven Station',
    },
    accent: {
      primary: '#6E9464', // Sage Green
      secondary: '#D98245', // Warm Copper
      primarySoft: 'rgba(110, 148, 100, 0.15)',
      secondarySoft: 'rgba(217, 130, 69, 0.2)',
      ring: '#6E9464',
      buttonBg: '#6E9464',
      buttonText: '#FAF6EC',
      chipBg: '#E4EEDB',
      chipText: '#3F5D37',
      progressGradient: 'linear-gradient(90deg, #6E9464 0%, #D98245 100%)',
      stageGlow:
        'radial-gradient(circle at 42% 48%, rgba(217, 130, 69, 0.2) 0%, rgba(110, 148, 100, 0.14) 40%, transparent 70%)',
      pedestalTint: 'rgba(250, 246, 236, 0.94)',
      shadowTint: 'rgba(63, 93, 55, 0.2)',
    },
    loadingMessages: [
      'Cooking up ideas...',
      'Simmering the herb broth...',
      'Tasting for a pinch of salt...',
      'Plating up a hearty dish...',
    ],
  },

  cauldron: {
    id: 'cauldron',
    wing: 'alchemy',
    title: 'Enchanted Cauldron',
    subtitle: 'Brews & Alchemy',
    badgeIconName: 'cauldron',
    drawerTitle: 'Reagents & Flora',
    actionLabel: 'Brew',
    craftingTitle: 'Brewing in the Cauldron',
    slotCount: 6,
    minRequired: 2,
    slotLabels: ['Reagent 1', 'Reagent 2', 'Reagent 3', 'Reagent 4', 'Reagent 5', 'Reagent 6'],
    unlockLevel: 3,
    backdropClass: 'bg-cozy-stars',
    leftPetId: 'cinnamon_bun',
    rightCritterId: 'owl',
    edgeArrow: {
      direction: 'right',
      label: 'RUNES',
      targetSubView: 'runes',
      wing: 'alchemy',
      iconType: 'lucide',
      iconName: 'sparkles',
      unlockLevel: 7,
      lockedMessage: 'Rune Altar unlocks at level 7.',
      tutorialTarget: 'edge-arrow-runes',
      ariaLabel: 'Switch to Rune Inscription Altar',
    },
    accent: {
      primary: '#5E7E62', // Herbal Moss
      secondary: '#8C6BB1', // Soft Plum
      primarySoft: 'rgba(94, 126, 98, 0.16)',
      secondarySoft: 'rgba(140, 107, 177, 0.18)',
      ring: '#8C6BB1',
      buttonBg: '#5E7E62',
      buttonText: '#FAF6EC',
      chipBg: '#ECE5F4',
      chipText: '#563D73',
      progressGradient: 'linear-gradient(90deg, #5E7E62 0%, #8C6BB1 100%)',
      stageGlow:
        'radial-gradient(circle at 42% 48%, rgba(140, 107, 177, 0.2) 0%, rgba(94, 126, 98, 0.14) 40%, transparent 70%)',
      pedestalTint: 'rgba(250, 246, 236, 0.94)',
      shadowTint: 'rgba(86, 61, 115, 0.2)',
    },
    loadingMessages: [
      'Swirling starlight foam...',
      'Steeping woodland botanicals...',
      'Whispering over the brew...',
      'Distilling cozy essence...',
    ],
  },

  rune: {
    id: 'rune',
    wing: 'alchemy',
    title: 'Arcane Rune Altar',
    subtitle: 'Sigil Inscription',
    badgeIconName: 'rune',
    drawerTitle: 'Reagents & Runes',
    actionLabel: 'Inscribe',
    craftingTitle: 'Inscribing the Sigil',
    slotCount: 4,
    minRequired: 4,
    slotLabels: ['Sigil 1', 'Sigil 2', 'Sigil 3', 'Sigil 4'],
    unlockLevel: 7,
    backdropClass: 'bg-cozy-stars',
    leftPetId: 'cinnamon_bun',
    rightCritterId: 'owl',
    edgeArrow: {
      direction: 'left',
      label: 'CAULDRON',
      targetSubView: 'cauldron',
      wing: 'alchemy',
      iconType: 'lucide',
      iconName: 'flask',
      unlockLevel: 3,
      ariaLabel: 'Back to Enchanted Cauldron',
    },
    accent: {
      primary: '#B89B72', // Warm Sandstone
      secondary: '#E6B84C', // Starlight Gold
      primarySoft: 'rgba(184, 155, 114, 0.2)',
      secondarySoft: 'rgba(230, 184, 76, 0.24)',
      ring: '#E6B84C',
      buttonBg: '#9E7F56',
      buttonText: '#FAF6EC',
      chipBg: '#F6EBD4',
      chipText: '#6F5530',
      progressGradient: 'linear-gradient(90deg, #B89B72 0%, #E6B84C 100%)',
      stageGlow:
        'radial-gradient(circle at 42% 48%, rgba(230, 184, 76, 0.24) 0%, rgba(184, 155, 114, 0.16) 40%, transparent 70%)',
      pedestalTint: 'rgba(250, 246, 236, 0.94)',
      shadowTint: 'rgba(111, 85, 48, 0.22)',
    },
    loadingMessages: [
      'Attuning the sigils...',
      'Tracing sandstone glyphs...',
      'Channeling starlight gold...',
      'Sealing the arcane charm...',
    ],
  },
};

export function getStationTheme(stationId) {
  const key = stationId === 'runes' ? 'rune' : stationId;
  return STATION_THEMES[key] || STATION_THEMES.bake;
}

/**
 * Selectable workstation floor backdrops.
 * Keeps the exact image filenames under `public/workstation/bg/` untouched
 * while giving each backdrop a cozy in-game display name.
 */
export const WORKSTATION_BACKGROUNDS = [
  {
    id: 'default',
    name: 'Classic Oat Cream',
    subtitle: 'Soft signature canvas',
    imageUrl: null,
    swatch: '#F2EDE0',
  },
  {
    id: 'tea_garden',
    name: 'Tea Garden Terrace',
    subtitle: 'Terracotta stone & ginkgo',
    imageUrl: '/workstation/bg/bg%20-%20oriental%202.jpeg',
    swatch: '#E5B293',
  },
  {
    id: 'dim_sum_hearth',
    name: 'Steamed Bun Hearth',
    subtitle: 'Lanterns & cozy patchwork',
    imageUrl: '/workstation/bg/bg%20-%20cozy%20cartoon.webp',
    swatch: '#EBD3B5',
  },
  {
    id: 'sakura_tatami',
    name: 'Sakura Tatami',
    subtitle: 'Woven mats & cherry blossoms',
    imageUrl: '/workstation/bg/bg%20-%20japanese.jpeg',
    swatch: '#DFD2AE',
  },
  {
    id: 'persimmon_hanok',
    name: 'Persimmon Hanok',
    subtitle: 'Warm timber & autumn leaves',
    imageUrl: '/workstation/bg/bg%20-%20korean.jpeg',
    swatch: '#D8B78E',
  },
  {
    id: 'starlit_bazaar',
    name: 'Starlit Bazaar',
    subtitle: 'Spiced mosaic & brass pots',
    imageUrl: '/workstation/bg/bg%20-%20middle%20east.jpeg',
    swatch: '#DF9F73',
  },
  {
    id: 'sunlit_courtyard',
    name: 'Sunlit Courtyard',
    subtitle: 'Lavender tiles & café cups',
    imageUrl: '/workstation/bg/bg%20-%20middle%20east%202.jpeg',
    swatch: '#D99E76',
  },
  {
    id: 'cloud_pavilion',
    name: 'Cloud Pavilion',
    subtitle: 'Auspicious clouds & silk knots',
    imageUrl: '/workstation/bg/bg%20-%20oriental.jpeg',
    swatch: '#F0DFBE',
  },
];

export const DEFAULT_STATION_BACKGROUNDS = {
  bake: 'default',
  cook: 'tea_garden',
  cauldron: 'default',
  rune: 'default',
};

export function getWorkstationBackground(bgId, stationId = 'bake') {
  const fallbackId = DEFAULT_STATION_BACKGROUNDS[stationId] || 'default';
  const targetId = bgId || fallbackId;
  return (
    WORKSTATION_BACKGROUNDS.find((bg) => bg.id === targetId) ||
    WORKSTATION_BACKGROUNDS[0]
  );
}
