import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APPLIANCE_TYPES,
  CUSTOMER_CRITTERS,
  FACING_ORDER,
  GRID_SIZE,
  MARKET_TOP_CATALOG,
  PLACEABLE_CATALOG,
  STARTER_RECIPE_IDS,
  createApplianceState,
  createInitialGameState,
  createInitialGardenPlots,
  createInitialMarketState,
  createInitialStash,
  createStarterDiscoveries,
  getApplianceUpgradeCost,
  getStaffUpgradeCost,
} from '../data/seedData';

import { APOTHECARY_FORMULAS, CAULDRON_FORMULAS, RUNE_ALTAR_FORMULAS, WILD_RUNE } from '../data/apothecary';
import { EXTRA_SEEDS_CATALOG, INGREDIENT_CATALOG, SPOIL_DURATION_MS, STORAGE_CONTAINERS, getBotanicaClass } from '../data/catalog';
import {
  DECAY_WINDOWS_MS,
  GARDEN_GRID_SIZE,
  GARDEN_TOTEM_COL,
  GARDEN_TOTEM_ROW,
  NEXT_DECAY_STATE,
  TOOL_UPGRADE_TIERS,
  getDeterministicGrassVariant,
} from '../data/gardenCatalog';
import { CUSTOMIZATION_THEMES, FLOOR_SWATCHES, THEMED_PLACEABLE_ITEMS, WALL_SWATCHES } from '../data/cafeCustomizationCatalog';
import { COOK_RECIPES, sortItemIds } from '../data/recipes';
import { evaluateCafeSeating, getAdjacentTile, getConnectedTableDeliverySpots, isChairValid } from '../utils/seatingValidator';
import { playSfx } from '../utils/soundFx';
import { getWaiterCarryLimits } from '../utils/staffCarry';
import {
  APPLIANCE_WORKSTATION,
  GRIME_PER_APPLIANCE_BATCH,
  MAID_WORKSTATION_DIRT_THRESHOLD,
  MAX_CLEANLINESS,
  PLAYER_SCRUB_AMOUNT,
  WORKSTATION_APPLIANCE,
  WORKSTATION_IDS,
  WORKSTATION_LABELS,
  adjustCleanliness,
  getCleanlinessSpeedMultiplier,
  getCraftGrime,
  getDirtLevel,
  getStationCleanliness,
  normalizeCleanliness,
  normalizeStationId,
} from '../utils/workstationCleanliness';
import {
  CASHIER_PROCESS_TICKS,
  OVERWORK_STAMINA_RATIO,
  SIM_TICK_MS,
  getOverworkThresholdMs,
  getStaffEffectiveStats,
  getStaffIncentiveAmount,
  getStaffRestDurationMs,
  getStaffTipsCap,
  getStaminaRecoveryCost,
} from '../utils/staffMechanics';
import { GameContext } from './useGame';
import {
  buyThemeRpc,
  claimBoardBonusRpc,
  devCheatRpc,
  devSetGoldRpc,
  saveGameStateRpc,
} from '../services/gameApi';

const CHAIR_FACING_ORDER = ['N', 'W', 'S', 'E'];
const WORKSPACE_UNLOCK_LEVELS = { bake: 1, cook: 5, cauldron: 3, rune: 7 };
const PRIORITY_CUSTOMER_ORDER = ['fox', 'doe', 'oguri_cap']; // Still In Love -> Admire Vega -> Oguri Cap
const PASSIVE_CAFE_INCOME_GOLD_PER_MINUTE = 50;
const PASSIVE_CAFE_INCOME_INTERVAL_MS = 60_000;

// Recent café activity feed (transient, not persisted): explains background
// gold/XP/rep gains from passive income and staff-run sales in any mode.
function appendActivityLog(log, text, at = Date.now()) {
  return [
    ...(Array.isArray(log) ? log : []),
    { id: `act_${at}_${Math.random().toString(36).slice(2, 6)}`, at, text },
  ].slice(-30);
}
const STORAGE_KEY = 'pocket_pantry_milestone1_v1';
const WILD_FORAGE_COOLDOWN_MS = 60_000;
const HARVEST_CROPS = Object.fromEntries(
  Object.values(INGREDIENT_CATALOG)
    .filter((entry) => entry.harvested)
    .map((entry) => [entry.id, entry])
);

function normalizeActiveMode(mode) {
  if (mode === 'Forage') return 'Garden';
  if (mode === 'Cook') return 'Bake';
  if (mode === 'Apothecary') return 'Cauldron';
  if (['Garden', 'Bake', 'Cafe', 'Cauldron'].includes(mode)) return mode;
  return 'Cafe';
}

function parseServerDatetime(val) {
  if (!val) return null;
  if (typeof val === 'number') return val;
  const iso = String(val).includes('T') ? String(val) : `${String(val).replace(' ', 'T')}Z`;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? Date.parse(String(val)) || null : parsed;
}

export function mergeServerGardenData(serverGarden) {
  if (!serverGarden) return null;
  const tileMap = {};
  for (const row of serverGarden.gardenTiles || []) {
    const r = Number(row.row_idx);
    const c = Number(row.col_idx);
    if (!Number.isInteger(r) || !Number.isInteger(c)) continue;
    tileMap[`${r},${c}`] = {
      row: r,
      col: c,
      soilState: row.soil_state || 'grassland',
      grassVariant: Number(row.grass_variant ?? 0),
      seedId: row.seed_id || null,
      isWatered: Boolean(Number(row.is_watered)),
      fertilizerType: row.fertilizer_type || null,
      plantedAt: row.planted_at_ms ? Number(row.planted_at_ms) : parseServerDatetime(row.planted_at),
      harvestAt: row.harvest_at_ms ? Number(row.harvest_at_ms) : parseServerDatetime(row.harvest_at),
      untendedSince: row.untended_since_ms ? Number(row.untended_since_ms) : parseServerDatetime(row.untended_since),
    };
  }
  return {
    gardenTiles: tileMap,
    compostPoints: Number(serverGarden.compostPoints) || 0,
    gardenToolTiers: serverGarden.gardenToolTiers || { scythe: 1, rake: 1, hoe: 1, watering_can: 1 },
    activeTotemRune: serverGarden.activeTotemRune || null,
  };
}

function syncLocalGardenOvergrowth(gardenTiles = {}, nowTs = Date.now()) {
  let changed = false;
  const next = { ...gardenTiles };
  for (const [key, tile] of Object.entries(next)) {
    if (!tile || !DECAY_WINDOWS_MS[tile.soilState] || !tile.untendedSince) continue;
    let state = tile.soilState;
    let cursor = tile.untendedSince;
    let stepChanged = false;
    let grassVariant = tile.grassVariant;

    for (let i = 0; i < 3; i++) {
      const win = DECAY_WINDOWS_MS[state];
      if (!win || nowTs - cursor < win) break;
      cursor += win;
      state = NEXT_DECAY_STATE[state];
      stepChanged = true;
      if (state === 'grassland') {
        grassVariant = Math.floor(Math.random() * 4);
        break;
      }
    }

    if (stepChanged) {
      changed = true;
      next[key] = {
        ...tile,
        soilState: state,
        grassVariant,
        untendedSince: state === 'grassland' ? null : cursor,
        seedId: null,
        isWatered: false,
        fertilizerType: null,
        plantedAt: null,
        harvestAt: null,
      };
    }
  }
  return changed ? next : gardenTiles;
}

export function getGardenEcosystemStatus(gardenTiles = {}, seeds = [], nowTs = Date.now()) {
  const entries = Object.values(gardenTiles || {});
  const nonGrass = entries.filter((t) => t && t.soilState !== 'grassland').length;
  const grasslandCount = GARDEN_GRID_SIZE * GARDEN_GRID_SIZE - nonGrass;
  let bloomingNectarCount = 0;
  for (const tile of entries) {
    if (tile?.soilState === 'planted' && tile.harvestAt && tile.harvestAt <= nowTs) {
      const seed = seeds.find((s) => s.id === tile.seedId) || EXTRA_SEEDS_CATALOG[tile.seedId];
      if (seed && getBotanicaClass(seed.ingredientId) === 'Blossom & Nectar Flora') {
        bloomingNectarCount += 1;
      }
    }
  }
  const active = grasslandCount >= 15 || bloomingNectarCount >= 1;
  return {
    grasslandCount,
    bloomingNectarCount,
    active,
    farmFreshRepBonus: active ? 1 : 0,
  };
}

export function getCafeSpatialBonuses(gameState) {
  const grid = gameState?.grid || [];
  const wallSegments = gameState?.wallSegments || {};
  const wallSwatch = gameState?.wallSwatch || 'parchment_wainscot';
  const entrancePos = gameState?.entrancePos || null;
  const exitPos = gameState?.exitPos || null;

  // 1) Entrance & Exit Flow (+10% speed when distinct, -15% slowdown when same tile)
  const entranceReady = Boolean(entrancePos && exitPos);
  const isBottleneck = Boolean(
    entrancePos && exitPos && entrancePos.row === exitPos.row && entrancePos.col === exitPos.col
  );
  const oneWayFlow = Boolean(entranceReady && !isBottleneck);
  const speedMultiplier = oneWayFlow ? 0.9 : isBottleneck ? 1.2 : 1;

  // 2) Welcome Mat & Cleanliness Link (-30% stains when entrance is near rug/mat or decor)
  let hasWelcomeMat = false;
  if (entrancePos) {
    const checkCoords = [
      [entrancePos.row, entrancePos.col],
      [entrancePos.row - 1, entrancePos.col],
      [entrancePos.row + 1, entrancePos.col],
      [entrancePos.row, entrancePos.col - 1],
      [entrancePos.row, entrancePos.col + 1],
    ];
    for (const [r, c] of checkCoords) {
      const cell = grid[r]?.[c];
      if (!cell) continue;
      if (
        cell.objectType === 'decor' ||
        ['cream_checker', 'moss_flagstone', 'amethyst_mosaic', 'terracotta_tile'].includes(cell.floorSwatch) ||
        cell.floorSwatch?.endsWith('_checker') ||
        cell.floorSwatch?.endsWith('_mosaic')
      ) {
        hasWelcomeMat = true;
        break;
      }
    }
  }

  // 3) Theme Harmony Aura (60%+ shared theme across walls, floors, tables & chairs -> +15% Rep)
  const themeCounts = {};
  let totalThemed = 0;
  const floorThemeById = new Map(FLOOR_SWATCHES.map((s) => [s.id, s.theme_id]));
  const wallThemeById = new Map(WALL_SWATCHES.map((w) => [w.id, w.theme_id]));

  for (let i = 0; i < GRID_SIZE; i++) {
    for (const side of ['left', 'right']) {
      const wid = wallSegments[`${side}-${i}`] || wallSwatch;
      const wTheme = wallThemeById.get(wid);
      if (wTheme) {
        themeCounts[wTheme] = (themeCounts[wTheme] || 0) + 1;
        totalThemed++;
      }
    }
  }
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = grid[r]?.[c];
      if (!cell) continue;
      const fTheme = floorThemeById.get(cell.floorSwatch);
      if (fTheme) {
        themeCounts[fTheme] = (themeCounts[fTheme] || 0) + 1;
        totalThemed++;
      }
      if (['table', 'chair'].includes(cell.objectType) && cell.theme_id) {
        themeCounts[cell.theme_id] = (themeCounts[cell.theme_id] || 0) + 3;
        totalThemed += 3;
      }
    }
  }

  let bestThemeId = null;
  let bestCount = 0;
  for (const [tId, cnt] of Object.entries(themeCounts)) {
    if (cnt > bestCount) {
      bestCount = cnt;
      bestThemeId = tId;
    }
  }
  const sharePct = totalThemed > 0 ? Math.round((bestCount / totalThemed) * 100) : 0;
  const harmonyActive = sharePct >= 60 && Boolean(bestThemeId);
  const harmonyThemeName =
    CUSTOMIZATION_THEMES.find((t) => t.id === bestThemeId)?.name || bestThemeId || '';

  return {
    entranceReady,
    oneWayFlow,
    isBottleneck,
    speedMultiplier,
    hasWelcomeMat,
    stainChanceFactor: hasWelcomeMat ? 0.7 : 1,
    themeHarmony: {
      active: harmonyActive,
      themeId: bestThemeId,
      themeName: harmonyThemeName,
      sharePct,
      repBonusPct: harmonyActive ? 15 : 0,
    },
  };
}

function getDailyChefsWhim(recipes, existingWhim) {
  const dateKey = new Date().toISOString().slice(0, 10);
  if (
    existingWhim &&
    existingWhim.dateKey === dateKey &&
    existingWhim.patisserieId &&
    existingWhim.hearthcraftId &&
    existingWhim.cauldronBrewId
  ) {
    return existingWhim;
  }
  const patisserie = recipes.filter((r) => r.fantasyType === 'patisserie');
  const hearthcraft = recipes.filter((r) => r.fantasyType === 'hearthcraft');
  const cauldronBrews = recipes.filter((r) => r.fantasyType === 'cauldron_brews');
  const seedHash = [...dateKey].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const pick = (list, offset) =>
    list.length > 0 ? list[(seedHash + offset) % list.length].id : null;
  return {
    dateKey,
    patisserieId: pick(patisserie, 1),
    hearthcraftId: pick(hearthcraft, 3),
    cauldronBrewId: pick(cauldronBrews, 7),
    served: { patisserie: false, hearthcraft: false, cauldron: false },
    bonusClaimed: false,
  };
}

function trackChefsWhimSale(prevWhim, purchasedItems, recipes) {
  const whim = getDailyChefsWhim(recipes, prevWhim);
  const nextServed = { ...(whim.served || {}) };
  for (const item of purchasedItems || []) {
    if (item.recipeId === whim.patisserieId) nextServed.patisserie = true;
    if (item.recipeId === whim.hearthcraftId) nextServed.hearthcraft = true;
    if (item.recipeId === whim.cauldronBrewId) nextServed.cauldron = true;
  }
  const allThree = nextServed.patisserie && nextServed.hearthcraft && nextServed.cauldron;
  const newlyCompleted = allThree && !whim.bonusClaimed;
  return {
    chefsWhim: {
      ...whim,
      served: nextServed,
      bonusClaimed: whim.bonusClaimed || newlyCompleted,
    },
    trioBonusRep: newlyCompleted ? 25 : 0,
  };
}

function mergeSavedItems(defaultItems, savedItems = []) {
  const savedById = new Map(savedItems.map((item) => [item.id, item]));
  const merged = defaultItems.map((item) => ({
    ...item,
    ...savedById.get(item.id),
  }));
  const defaultIds = new Set(defaultItems.map((item) => item.id));
  return merged.concat(savedItems.filter((item) => !defaultIds.has(item.id)));
}

function migrateSelectedTool(savedTool, defaultTool) {
  const tool = { ...defaultTool, ...(savedTool || {}) };
  if (tool.tab === 'furniture') {
    if (tool.itemId === 'eraser') {
      return {
        ...tool,
        tab: 'counters_storage',
        itemId: 'counter',
        baseType: 'counter',
        toolMode: 'stash',
      };
    }

    const themedItem = THEMED_PLACEABLE_ITEMS.find(
      (item) =>
        item.theme_id === 'cozy_cartoon' &&
        item.baseType === tool.itemId &&
        ['table', 'chair'].includes(item.baseType)
    );
    if (themedItem) {
      return {
        ...tool,
        tab: themedItem.category,
        itemId: themedItem.id,
        baseType: themedItem.baseType,
        theme_id: themedItem.theme_id,
        variant_id: themedItem.variant_id,
      };
    }
    return { ...tool, tab: 'counters_storage', baseType: tool.itemId };
  }

  if (tool.tab === 'appliances' && APPLIANCE_TYPES.includes(tool.itemId)) {
    const themedItem = THEMED_PLACEABLE_ITEMS.find(
      (item) => item.theme_id === 'cozy_cartoon' && item.baseType === tool.itemId
    );
    return themedItem
      ? {
          ...tool,
          itemId: themedItem.id,
          baseType: themedItem.baseType,
          theme_id: themedItem.theme_id,
          variant_id: themedItem.variant_id,
        }
      : tool;
  }
  return tool;
}

const MAX_STAFF_LEVEL = 30;
const STAFF_XP_PER_LEVEL = 100;
const LEVEL_UP_MILESTONES = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

function getStorageCapacity(grid) {
  let fridge = 0;
  let basket = 0;
  let pantry = 0;
  (grid || []).forEach((row) =>
    row.forEach((cell) => {
      const def = STORAGE_CONTAINERS[cell.objectType];
      if (!def) return;
      if (def.storageKey === 'fridge') fridge += def.capacity;
      if (def.storageKey === 'basket') basket += def.capacity;
      if (def.storageKey === 'pantry') pantry += def.capacity;
    })
  );
  return { fridge, basket, pantry, dry: basket + pantry, total: fridge + basket + pantry };
}

function countStorageUsage(inventory) {
  const ingredients = inventory?.ingredients || [];
  const spoiled = inventory?.spoiled || [];

  const sumByStorage = (list, target) =>
    list.filter((item) => item.storage === target).reduce((sum, item) => sum + (item.qty || 0), 0);

  const fridge = sumByStorage(ingredients, 'fridge') + sumByStorage(spoiled, 'fridge');
  const basket = sumByStorage(ingredients, 'basket') + sumByStorage(spoiled, 'basket');
  const pantry = sumByStorage(ingredients, 'pantry') + sumByStorage(spoiled, 'pantry');
  const satchel =
    ingredients
      .filter((item) => !['fridge', 'basket', 'pantry'].includes(item.storage))
      .reduce((sum, item) => sum + (item.qty || 0), 0) +
    spoiled
      .filter((item) => !['fridge', 'basket', 'pantry'].includes(item.storage))
      .reduce((sum, item) => sum + (item.qty || 0), 0);
  const spoiledTotal = spoiled.reduce((sum, item) => sum + (item.qty || 0), 0);

  return {
    satchel,
    fridge,
    basket,
    pantry,
    dry: basket + pantry,
    spoiled: spoiledTotal,
    totalUsed: fridge + basket + pantry + satchel,
  };
}

function applyStaffXpAndLevel(member, addedXp) {
  const baseStamina = member.baseStamina || 100;
  let level = Math.min(MAX_STAFF_LEVEL, Math.max(1, member.level || 1));
  let staffXp = (member.staffXp || 0) + addedXp;
  while (level < MAX_STAFF_LEVEL && staffXp >= STAFF_XP_PER_LEVEL) {
    staffXp -= STAFF_XP_PER_LEVEL;
    level += 1;
  }
  const maxStamina = Math.round(baseStamina * (1 + (level - 1) * 0.01));
  const baseTipsCap = member.baseTipsCap || member.tipsCap || 500;
  const tipsCap = getStaffTipsCap({ ...member, baseTipsCap, level });
  return {
    ...member,
    level,
    staffXp,
    baseStamina,
    maxStamina,
    baseTipsCap,
    tipsCap,
    stamina: Math.min(maxStamina, member.stamina ?? maxStamina),
  };
}

export function migrateSavedState(parsed) {
  const initial = createInitialGameState();
  const savedInventory = parsed.inventory || {};
  const savedRecipes = parsed.recipes || [];
  const savedTasks = parsed.tasks || {};
  const savedMail = parsed.mail || [];

  const savedRoster = Array.isArray(parsed.staffRoster) ? parsed.staffRoster : null;
  const savedMarket = parsed.market || {};

  const recoveredSpoiled = Array.isArray(savedInventory.spoiled) ? [...savedInventory.spoiled] : [];
  const rawIngredients = mergeSavedItems(initial.inventory.ingredients, savedInventory.ingredients);
  const cleanedIngredients = rawIngredients.map((item) => {
    const cat = INGREDIENT_CATALOG[item.id];
    const base = cat ? { ...cat, ...item, name: cat.name, icon: cat.icon, requiresCold: cat.requiresCold } : item;
    if (item.storage === 'spoiled' || item.name === 'Spoiled Food') {
      if ((item.qty || 0) > 0) {
        recoveredSpoiled.push({
          id: `spoiled_${item.id}_migrated`,
          originalId: item.id,
          name: `Spoiled ${cat?.name || 'Food'}`,
          icon: '🦠',
          qty: item.qty,
          storage: 'basket',
        });
      }
      return {
        ...base,
        qty: 0,
        storage: cat?.requiresCold ? 'basket' : 'pantry',
        freshness: 100,
        expiresAt: null,
      };
    }
    return {
      ...base,
      requiresCold: cat ? cat.requiresCold : Boolean(item.requiresCold),
    };
  });

  return {
    ...initial,
    ...parsed,
    player: {
      ...initial.player,
      ...(parsed.player || {}),
      levelMilestonesClaimed: Array.isArray(parsed.player?.levelMilestonesClaimed)
        ? parsed.player.levelMilestonesClaimed.filter((level) => LEVEL_UP_MILESTONES.includes(level))
        : [],
      levelUpNotice: parsed.player?.levelUpNotice || null,
    },
    unlockedThemes: Array.isArray(parsed.unlockedThemes) ? parsed.unlockedThemes : ['cozy_cartoon'],
    devUnlocksActive: Boolean(parsed.devUnlocksActive),
    ignoreInventoryLimit: false,
    activeMode: normalizeActiveMode(parsed.activeMode || initial.activeMode),
    kitchenSubView:
      parsed.kitchenSubView === 'cook' || parsed.activeMode === 'Cook' ? 'cook' : 'bake',
    alchemySubView: parsed.alchemySubView === 'runes' ? 'runes' : 'cauldron',
    workstationCleanliness: normalizeCleanliness(parsed.workstationCleanliness),
    orderTickets: Array.isArray(parsed.orderTickets) ? parsed.orderTickets : [],
    firstDiscoveries: {
      ...createStarterDiscoveries(),
      ...(parsed.firstDiscoveries && typeof parsed.firstDiscoveries === 'object'
        ? parsed.firstDiscoveries
        : {}),
    },
    wallSegments:
      parsed.wallSegments && typeof parsed.wallSegments === 'object'
        ? parsed.wallSegments
        : initial.wallSegments,
    entrancePos:
      parsed.entrancePos !== undefined ? parsed.entrancePos : initial.entrancePos,
    exitPos: parsed.exitPos !== undefined ? parsed.exitPos : initial.exitPos,
    sparkles: (Array.isArray(parsed.sparkles)
      ? parsed.sparkles.filter((sp) => !['sp_1', 'sp_2'].includes(sp.id))
      : initial.sparkles
    ).map(
      (sp, idx) => ({
        ...sp,
        stainVariant: Number.isInteger(sp.stainVariant) ? sp.stainVariant % 4 : idx % 4,
      })
    ),
    recentCafeSales: Array.isArray(parsed.recentCafeSales)
      ? parsed.recentCafeSales.filter((recipeId) => typeof recipeId === 'string').slice(-20)
      : initial.recentCafeSales || [],
    activityLog: Array.isArray(parsed.activityLog)
      ? parsed.activityLog
          .filter((entry) => entry && typeof entry.text === 'string')
          .slice(-30)
      : [],
    selectedTool: migrateSelectedTool(parsed.selectedTool, initial.selectedTool),
    inventory: {
      ...initial.inventory,
      ...savedInventory,
      ingredients: cleanedIngredients,
      spoiled: recoveredSpoiled,
      seeds: mergeSavedItems(initial.inventory.seeds, savedInventory.seeds).map((seed) => {
        const catalogSeed = EXTRA_SEEDS_CATALOG[seed.id];
        return catalogSeed ? { ...seed, growSeconds: catalogSeed.growSeconds } : seed;
      }),
      runes: mergeSavedItems(initial.inventory.runes, savedInventory.runes),
    },
    recipes: initial.recipes.map((recipe) => {
      const saved = savedRecipes.find((item) => item.id === recipe.id);
      const discovered =
        STARTER_RECIPE_IDS.includes(recipe.id) ||
        Boolean(
          parsed.firstDiscoveries &&
            typeof parsed.firstDiscoveries === 'object' &&
            parsed.firstDiscoveries[recipe.id]
        );
      return saved ? { ...recipe, ...saved, unlocked: discovered } : { ...recipe, unlocked: discovered };
    }),
    chefsWhim: getDailyChefsWhim(initial.recipes, parsed.chefsWhim),
    gardenPlots:
      Array.isArray(parsed.gardenPlots) && parsed.gardenPlots.length === 6
        ? parsed.gardenPlots
        : createInitialGardenPlots(),
    gardenTiles:
      parsed.gardenTiles && typeof parsed.gardenTiles === 'object' && !Array.isArray(parsed.gardenTiles)
        ? syncLocalGardenOvergrowth(parsed.gardenTiles, Date.now())
        : {},
    compostPoints: Number(parsed.compostPoints) || 0,
    gardenToolTiers: {
      scythe: 1,
      rake: 1,
      hoe: 1,
      watering_can: 1,
      ...(parsed.gardenToolTiers || {}),
    },
    activeTotemRune: parsed.activeTotemRune || null,
    gardenActiveTool: parsed.gardenActiveTool || 'smart',
    gardenAoeChoice: [1, 2, 3].includes(Number(parsed.gardenAoeChoice))
      ? Number(parsed.gardenAoeChoice)
      : null,
    gardenSelectedSeedId: parsed.gardenSelectedSeedId || 'seed_honeyberry',
    gardenSelectedFertilizerId: parsed.gardenSelectedFertilizerId || 'rich_loam_fertilizer',
    wildForageReadyAt: Number(parsed.wildForageReadyAt) || 0,
    discoveredCombinations: Array.isArray(parsed.discoveredCombinations)
      ? parsed.discoveredCombinations
      : [],
    cafeStock:
      parsed.cafeStock && typeof parsed.cafeStock === 'object' && !Array.isArray(parsed.cafeStock)
        ? Object.fromEntries(
            Object.entries(parsed.cafeStock).map(([recipeId, quantity]) => [
              recipeId,
              Math.max(0, Math.floor(Number(quantity) || 0)),
            ])
          )
        : {},
    cafeOpen: parsed.cafeOpen !== false,
    staffRoster: (savedRoster
      ? initial.staffRoster.map((def) => {
          const found = savedRoster.find((s) => s.id === def.id);
          return found
            ? {
                ...def,
                ...found,
                name:
                  ['staff_pip', 'staff_sage', 'staff_oatmeal', 'staff_maple'].includes(def.id)
                    ? def.name
                    : found.name || def.name,
                baseTipsCap: def.baseTipsCap || def.tipsCap || 500,
              }
            : def;
        })
      : initial.staffRoster).map((member) => {
        const level = Math.min(MAX_STAFF_LEVEL, Math.max(1, Number(member.level) || 1));
        const baseStamina = member.baseStamina || 100;
        const maxStamina = Math.round(baseStamina * (1 + (level - 1) * 0.01));
        const baseTipsCap = member.baseTipsCap || member.tipsCap || 500;
        const tipsCap = getStaffTipsCap({ ...member, baseTipsCap, level });
        const stamina = Math.max(0, Math.min(maxStamina, Number(member.stamina ?? maxStamina)));
        const workedMs = Math.max(0, Number(member.workedMs) || 0);
        return {
          ...member,
          level,
          baseStamina,
          maxStamina,
          stamina,
          baseTipsCap,
          tipsCap,
          tipsEarned: Math.max(0, Math.min(tipsCap, Number(member.tipsEarned) || 0)),
          workedMs,
          overworked: Boolean(member.overworked) && (
            workedMs >= getOverworkThresholdMs({ level }) ||
            stamina <= Math.round(maxStamina * OVERWORK_STAMINA_RATIO)
          ),
          restStartedAt: member.restStartedAt || null,
          restEndsAt: member.restEndsAt || null,
          restStartStamina: member.restStartStamina ?? null,
          checkoutJob: null,
        };
      }),
    staffSlots: {
      ...initial.staffSlots,
      ...(parsed.staffSlots || {}),
    },
    stash: Array.isArray(parsed.stash) ? parsed.stash : createInitialStash(),
    market: {
      ...createInitialMarketState(),
      ...savedMarket,
      topShelf: Array.isArray(savedMarket.topShelf)
        ? savedMarket.topShelf
        : createInitialMarketState().topShelf,
      bottomShelf: Array.isArray(savedMarket.bottomShelf)
        ? savedMarket.bottomShelf
        : createInitialMarketState().bottomShelf,
    },
    customers: Array.isArray(parsed.customers)
      ? parsed.customers.map((customer) => (
        customer.critterId === 'squirrel' && customer.name === 'Pipkin Squirrel'
          ? { ...customer, name: 'Haru Urara' }
          : customer.critterId === 'doe' && customer.name === 'Clover Doe'
          ? { ...customer, name: 'Admire Vega' }
          : customer.critterId === 'hedgehog' && customer.name === 'Hazel Hedgehog'
            ? { ...customer, name: 'Admire vega' }
            : customer.critterId === 'fox' && customer.name === 'Milo Fox'
              ? { ...customer, name: 'Still In Love' }
              : customer.critterId === 'owl' && customer.name === 'Barnaby Owl'
                ? { ...customer, name: 'Oguri Cap' }
                : customer
      ))
      : [],
    tasks: Object.fromEntries(
      Object.entries(initial.tasks).map(([tab, defaults]) => {
        const savedById = new Map((savedTasks[tab] || []).map((task) => [task.id, task]));
        return [
          tab,
          defaults.map((task) => ({ ...task, ...savedById.get(task.id) })),
        ];
      })
    ),
    mail: initial.mail.map((letter) => {
      const saved = savedMail.find((item) => item.id === letter.id);
      return saved ? { ...letter, ...saved, gift: { ...letter.gift, ...saved.gift } } : letter;
    }),
    stats: { ...initial.stats, ...parsed.stats },
    settings: { ...initial.settings, ...parsed.settings },
  };
}

function itemCollection(inventory, itemId) {
  if ((inventory.ingredients || []).some((item) => item.id === itemId)) return 'ingredients';
  if ((inventory.seeds || []).some((item) => item.id === itemId)) return 'seeds';
  if ((inventory.runes || []).some((item) => item.id === itemId)) return 'runes';
  return null;
}

function hasInventoryItems(inventory, itemIds, multiplier = 1) {
  const safeMult = Math.max(1, Math.floor(Number(multiplier) || 1));
  const required = itemIds.reduce((counts, id) => {
    counts[id] = (counts[id] || 0) + safeMult;
    return counts;
  }, {});
  return Object.entries(required).every(([id, quantity]) => {
    const collection = itemCollection(inventory, id);
    const item = collection && inventory[collection].find((entry) => entry.id === id);
    return item && (Number(item.qty) || 0) >= quantity;
  });
}

function consumeInventoryItems(inventory, itemIds, multiplier = 1) {
  const safeMult = Math.max(1, Math.floor(Number(multiplier) || 1));
  const required = itemIds.reduce((counts, id) => {
    counts[id] = (counts[id] || 0) + safeMult;
    return counts;
  }, {});
  const next = {
    ...inventory,
    ingredients: [...(inventory.ingredients || [])],
    seeds: [...(inventory.seeds || [])],
    runes: [...(inventory.runes || [])],
  };
  Object.entries(required).forEach(([id, quantity]) => {
    const collection = itemCollection(next, id);
    if (collection) {
      next[collection] = next[collection].map((item) =>
        item.id === id
          ? { ...item, qty: Math.max(0, (Number(item.qty) || 0) - quantity) }
          : item
      );
    }
  });
  return next;
}

function pickStorageForNewItem(inventory, grid, requiresCold, qty) {
  if (!grid) return requiresCold ? 'basket' : 'pantry';
  const cap = getStorageCapacity(grid);
  const usage = countStorageUsage(inventory);
  if (requiresCold) {
    if (usage.fridge + qty <= cap.fridge) return 'fridge';
    if (usage.basket + qty <= cap.basket) return 'basket';
    if (usage.pantry + qty <= cap.pantry) return 'pantry';
    return 'satchel';
  }
  if (usage.pantry + qty <= cap.pantry) return 'pantry';
  if (usage.basket + qty <= cap.basket) return 'basket';
  if (usage.fridge + qty <= cap.fridge) return 'fridge';
  return 'satchel';
}

function hasStorageSpaceForRewards(inventory, grid, rewards = [], ignoreLimit = false) {
  if (ignoreLimit) return true;
  const incomingQty = rewards
    .filter((r) => r.type === 'ingredient')
    .reduce((sum, r) => sum + (r.qty || 0), 0);
  if (incomingQty <= 0) return true;
  const cap = getStorageCapacity(grid);
  const usage = countStorageUsage(inventory);
  return usage.totalUsed + incomingQty <= cap.total;
}

function addInventoryItems(inventory, rewards = [], grid = null) {
  const nowTs = Date.now();
  const next = {
    ...inventory,
    ingredients: [...(inventory.ingredients || [])],
    spoiled: [...(inventory.spoiled || [])],
    seeds: [...(inventory.seeds || [])],
    runes: [...(inventory.runes || [])],
  };
  rewards.forEach((reward) => {
    const addQty = Math.max(0, Math.floor(Number(reward?.qty) || 0));
    if (addQty <= 0) return;
    const collection = reward.type === 'ingredient' ? 'ingredients' : `${reward.type}s`;
    if (!next[collection]) return;
    const cat = reward.type === 'ingredient' ? INGREDIENT_CATALOG[reward.id] : null;
    const requiresCold = cat ? cat.requiresCold : Boolean(reward.requiresCold);
    const existing = next[collection].find((item) => item.id === reward.id);

    if (existing) {
      let nextStorage = existing.storage;
      if (reward.type === 'ingredient' && (Number(existing.qty) || 0) === 0 && grid) {
        nextStorage = pickStorageForNewItem(next, grid, requiresCold, addQty);
      }
      const nextExpiresAt =
        reward.type === 'ingredient' && requiresCold && nextStorage !== 'fridge'
          ? existing.expiresAt || nowTs + SPOIL_DURATION_MS
          : reward.type === 'ingredient' && nextStorage === 'fridge'
            ? null
            : existing.expiresAt ?? null;
      next[collection] = next[collection].map((item) =>
        item.id === reward.id
          ? {
              ...item,
              name: cat?.name || item.name || reward.name,
              icon: cat?.icon || item.icon || reward.icon,
              requiresCold,
              qty: (Number(item.qty) || 0) + addQty,
              storage: nextStorage,
              freshness: nextStorage === 'fridge' ? 100 : item.freshness ?? 100,
              expiresAt: nextExpiresAt,
            }
          : item
      );
    } else {
      const { type: itemType, qty: _ignoredQty, ...item } = reward;
      void _ignoredQty;
      if (!['ingredient', 'seed', 'rune'].includes(itemType)) return;
      if (itemType === 'ingredient') {
        const storage = pickStorageForNewItem(next, grid, requiresCold, addQty);
        next[collection] = [
          ...next[collection],
          {
            ...(cat || {}),
            ...item,
            requiresCold,
            qty: addQty,
            storage,
            freshness: 100,
            expiresAt: requiresCold && storage !== 'fridge' ? nowTs + SPOIL_DURATION_MS : null,
          },
        ];
      } else {
        next[collection] = [...next[collection], { ...item, qty: addQty }];
      }
    }
  });
  return next;
}

function getTaskProgressForState(task, gameState) {
  switch (task.metric) {
    case 'activeSeats':
      return evaluateCafeSeating(gameState.grid).activeSeats;
    case 'dishesServed':
    case 'appliancesUpgraded':
    case 'sparklesCleaned':
    case 'jobsStarted':
    case 'gardenHarvests':
    case 'recipesDiscovered':
    case 'wildForages':
    case 'syntheses':
      return gameState.stats[task.metric] || 0;
    case 'reputation':
      return gameState.player.reputation;
    case 'level':
      return gameState.player.level;
    default:
      return 0;
  }
}

function processCustomerPurchaseInState(gameState, customerId, purchasedAt) {
  const guest = (gameState.customers || []).find(
    (customer) => customer.id === customerId && customer.state === 'seated'
  );
  if (!guest) return { state: gameState, purchase: null };

  const availableDishes = Object.entries(gameState.cafeStock || {})
    .filter(([, quantity]) => quantity > 0)
    .map(([recipeId, quantity]) => ({
      recipe: gameState.recipes.find((item) => item.id === recipeId),
      quantity,
    }))
    .filter(({ recipe }) => recipe && gameState.firstDiscoveries?.[recipe.id]);

  if (availableDishes.length === 0) {
    if (guest.thought === 'Browsing...') return { state: gameState, purchase: null };
    return {
      state: {
        ...gameState,
        customers: gameState.customers.map((customer) =>
          customer.id === customerId
            ? { ...customer, thought: 'Browsing...', purchase: null }
            : customer
        ),
      },
      purchase: null,
    };
  }

  const eatingDurationMs = 7000 + Math.floor(Math.random() * 9001);

  const foodDishes = availableDishes.filter(
    ({ recipe }) => recipe.fantasyType === 'patisserie' || recipe.fantasyType === 'hearthcraft'
  );
  const brewDishes = availableDishes.filter(
    ({ recipe }) => recipe.fantasyType === 'cauldron_brews' || recipe.appliance === 'coffee_machine'
  );

  // Pair a food dish + Cauldron Coffee for +20% Gold Combo Tip Bonus whenever both are stocked
  if (foodDishes.length > 0 && brewDishes.length > 0 && Math.random() < 0.75) {
    const chosenFood = foodDishes[Math.floor(Math.random() * foodDishes.length)];
    const chosenBrew = brewDishes[Math.floor(Math.random() * brewDishes.length)];
    const foodItem = {
      recipeId: chosenFood.recipe.id,
      quantity: 1,
      unitPrice: chosenFood.recipe.unitPrice || 1,
    };
    const brewItem = {
      recipeId: chosenBrew.recipe.id,
      quantity: 1,
      unitPrice: chosenBrew.recipe.unitPrice || 1,
    };
    const rawGold = foodItem.unitPrice + brewItem.unitPrice;
    const comboBonusGold = Math.max(1, Math.round(rawGold * 0.2));
    const purchase = {
      items: [foodItem, brewItem],
      unitsBought: 2,
      isCombo: true,
      comboBonusGold,
      totalGold: rawGold + comboBonusGold,
      startedAt: purchasedAt,
    };
    return {
      state: {
        ...gameState,
        cafeStock: {
          ...gameState.cafeStock,
          [chosenFood.recipe.id]: chosenFood.quantity - 1,
          [chosenBrew.recipe.id]: chosenBrew.quantity - 1,
        },
        customers: gameState.customers.map((customer) =>
          customer.id === customerId
            ? {
                ...customer,
                state: 'eating',
                eatingAt: purchasedAt,
                eatingDurationMs,
                purchase,
                thought: `Combo +20% (+${comboBonusGold}G): ${chosenFood.recipe.name} & ${chosenBrew.recipe.name}`,
              }
            : customer
        ),
      },
      purchase,
    };
  }

  const chosen = availableDishes[Math.floor(Math.random() * availableDishes.length)];
  const quantity = Math.min(chosen.quantity, 1 + Math.floor(Math.random() * 2));
  const item = {
    recipeId: chosen.recipe.id,
    quantity,
    unitPrice: chosen.recipe.unitPrice || 1,
  };
  const purchase = {
    items: [item],
    unitsBought: quantity,
    isCombo: false,
    comboBonusGold: 0,
    totalGold: quantity * item.unitPrice,
    startedAt: purchasedAt,
  };
  return {
    state: {
      ...gameState,
      cafeStock: {
        ...gameState.cafeStock,
        [chosen.recipe.id]: chosen.quantity - quantity,
      },
      customers: gameState.customers.map((customer) =>
        customer.id === customerId
          ? {
              ...customer,
              state: 'eating',
              eatingAt: purchasedAt,
              eatingDurationMs,
              purchase,
              thought: `×${quantity} ${chosen.recipe.name} · ${item.unitPrice}g ea`,
            }
          : customer
      ),
    },
    purchase,
  };
}

function getCustomerPurchaseDetails(guest, recipes, firstDiscoveries = {}) {
  if (guest.purchase?.items?.length) {
    const items = guest.purchase.items.filter((item) => firstDiscoveries[item.recipeId]);
    if (items.length === 0) {
      return { gold: 0, xp: 0, rep: 0, units: 0, items: [], comboBonusGold: 0, isCombo: false };
    }

    const base = items.reduce(
      (totals, item) => {
        const recipe = recipes.find((entry) => entry.id === item.recipeId);
        const quantity = Math.max(0, item.quantity || 0);
        return {
          gold: totals.gold + quantity * (item.unitPrice ?? recipe?.unitPrice ?? 0),
          xp: totals.xp + quantity * (recipe?.xpPerUnit ?? 0),
          rep: totals.rep + quantity * (recipe?.repPerUnit ?? 0),
          units: totals.units + quantity,
        };
      },
      { gold: 0, xp: 0, rep: 0, units: 0 }
    );
    const isCombo =
      Boolean(guest.purchase.isCombo) && items.length === guest.purchase.items.length;
    const comboBonusGold = isCombo ? guest.purchase.comboBonusGold || 0 : 0;
    return {
      ...base,
      gold: base.gold + comboBonusGold,
      items,
      comboBonusGold,
      isCombo,
    };
  }

  const legacyRecipe = recipes.find(
    (recipe) =>
      recipe.id === (guest.servedRecipeId || guest.orderRecipeId) &&
      firstDiscoveries[recipe.id]
  );
  return legacyRecipe
    ? {
        gold: legacyRecipe.unitPrice || 1,
        xp: legacyRecipe.xpPerUnit || 1,
        rep: legacyRecipe.repPerUnit || 1,
        units: 1,
        items: [{ recipeId: legacyRecipe.id, quantity: 1, unitPrice: legacyRecipe.unitPrice || 1 }],
        comboBonusGold: 0,
        isCombo: false,
      }
    : { gold: 0, xp: 0, rep: 0, units: 0, items: [], comboBonusGold: 0, isCombo: false };
}

function getMenuVarietyRep(purchase, recentCafeSales = []) {
  const recent = Array.isArray(recentCafeSales) ? recentCafeSales.slice(-20) : [];
  const recipeIds = [...new Set((purchase.items || []).map((item) => item.recipeId).filter(Boolean))];
  if (recipeIds.length === 0) {
    return { multiplier: 1, recentCafeSales: recent };
  }

  const recipeMultipliers = recipeIds.map((recipeId) => {
    const repeats = recent.filter((soldRecipeId) => soldRecipeId === recipeId).length;
    return Math.max(0.25, 1 - repeats * 0.15);
  });
  const multiplier = recipeMultipliers.reduce((sum, value) => sum + value, 0) / recipeMultipliers.length;
  return {
    multiplier,
    recentCafeSales: [...recent, ...recipeIds].slice(-20),
  };
}

function applyProgression(player, addedGold, addedXp, addedRep) {
  const startingLevel = player.level;
  let nextLevel = player.level;
  let nextXp = player.xp + addedXp;
  let nextXpToNext = player.xpToNext;

  while (nextXp >= nextXpToNext) {
    nextXp -= nextXpToNext;
    nextLevel += 1;
    nextXpToNext = Math.round(nextXpToNext * 1.35);
  }

  const claimedMilestones = new Set(player.levelMilestonesClaimed || []);
  let platinumCoins = Number(player.platinumCoins || 0);
  for (let lv = startingLevel + 1; lv <= nextLevel; lv += 1) platinumCoins += [5, 10, 15, 20].includes(lv) ? 10 : 5;
  const newMilestones = LEVEL_UP_MILESTONES.filter(
    (milestone) => milestone > startingLevel && milestone <= nextLevel && !claimedMilestones.has(milestone)
  );
  const milestoneRewardGold = newMilestones.reduce((sum, milestone) => sum + milestone * 100, 0);
  const updatedClaimedMilestones = [...claimedMilestones, ...newMilestones].sort((a, b) => a - b);
  const previousNotice = player.levelUpNotice;
  const levelUpNotice = newMilestones.length > 0
    ? {
        id: Date.now() + Math.random(),
        milestones: [...new Set([...(previousNotice?.milestones || []), ...newMilestones])],
        rewardGold: (previousNotice?.rewardGold || 0) + milestoneRewardGold,
      }
    : previousNotice || null;

  return {
    ...player,
    level: nextLevel,
    xp: nextXp,
    xpToNext: nextXpToNext,
    gold: Math.max(0, player.gold + addedGold + milestoneRewardGold),
    reputation: Math.max(0, player.reputation + addedRep),
    platinumCoins,
    levelMilestonesClaimed: updatedClaimedMilestones,
    levelUpNotice,
  };
}

function applyDiscoveryProgression(player, addedGold, addedXp, addedRep, isFirstDiscovery) {
  const progressed = applyProgression(player, addedGold, addedXp, addedRep);
  return { ...progressed, platinumCoins: Number(progressed.platinumCoins || 0) + (isFirstDiscovery ? 2 : 0) };
}

export function clearLegacyGameState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function getLegacyGameState() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.grid) || parsed.grid.length !== GRID_SIZE) {
      return null;
    }
    return migrateSavedState(parsed);
  } catch {
    return null;
  }
}

function loadSavedState() {
  return getLegacyGameState() || migrateSavedState(createInitialGameState());
}

function getAssignedStaffIds(staffSlots) {
  return [
    staffSlots.maid,
    staffSlots.cashier,
    staffSlots.waiter,
    staffSlots.chef,
    staffSlots.bonusUnlocked ? staffSlots.bonus : null,
  ].filter(Boolean);
}

function getActiveStaffForRole(staffRoster, staffSlots, role) {
  const assignedIds = getAssignedStaffIds(staffSlots);
  return staffRoster.filter(
    (member) =>
      member.hired &&
      member.role === role &&
      assignedIds.includes(member.id) &&
      member.status !== 'Resting'
  );
}

const ORTHO_WALK_DIRS = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

function isValidCafeCoord(row, col) {
  return row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE;
}

function isWalkableCafeTile(grid, row, col) {
  if (!isValidCafeCoord(row, col)) return false;
  return !grid[row]?.[col]?.objectType;
}

function manhattanDist(r1, c1, r2, c2) {
  return Math.abs(r1 - r2) + Math.abs(c1 - c2);
}

/**
 * Shortest-path BFS on the 12x12 cafe floor grid avoiding placed objects.
 * Returns { row, col, arrived } representing the next 1-tile step (or staying put if arrived/blocked).
 */
function findNextBfsStep(
  grid,
  fromRow,
  fromCol,
  targetRow,
  targetCol,
  { allowOccupiedTarget = false, stopAdjacent = false } = {}
) {
  if (!isValidCafeCoord(fromRow, fromCol) || !isValidCafeCoord(targetRow, targetCol)) {
    return { row: fromRow, col: fromCol, arrived: false };
  }

  const startDist = manhattanDist(fromRow, fromCol, targetRow, targetCol);
  if (fromRow === targetRow && fromCol === targetCol) {
    return { row: fromRow, col: fromCol, arrived: true };
  }
  if (stopAdjacent && startDist <= 1) {
    return { row: fromRow, col: fromCol, arrived: true };
  }

  const key = (r, c) => `${r},${c}`;
  const visited = new Set([key(fromRow, fromCol)]);
  const firstStep = new Map();
  const queue = [{ row: fromRow, col: fromCol }];

  const isGoal = (r, c) => {
    if (r === targetRow && c === targetCol) return true;
    if (stopAdjacent && manhattanDist(r, c, targetRow, targetCol) === 1) return true;
    return false;
  };

  while (queue.length > 0) {
    const curr = queue.shift();
    for (const [dr, dc] of ORTHO_WALK_DIRS) {
      const nr = curr.row + dr;
      const nc = curr.col + dc;
      if (!isValidCafeCoord(nr, nc)) continue;
      const nKey = key(nr, nc);
      if (visited.has(nKey)) continue;

      const reachingTargetTile = nr === targetRow && nc === targetCol;
      const canStep =
        isWalkableCafeTile(grid, nr, nc) || (allowOccupiedTarget && reachingTargetTile);
      if (!canStep) continue;

      visited.add(nKey);
      const initialMove =
        curr.row === fromRow && curr.col === fromCol
          ? { row: nr, col: nc }
          : firstStep.get(key(curr.row, curr.col));
      firstStep.set(nKey, initialMove);

      if (isGoal(nr, nc)) {
        const nextCell = initialMove || { row: nr, col: nc };
        const distAfter = manhattanDist(nextCell.row, nextCell.col, targetRow, targetCol);
        const arrived =
          (nextCell.row === targetRow && nextCell.col === targetCol) ||
          (stopAdjacent && distAfter <= 1);
        return { row: nextCell.row, col: nextCell.col, arrived };
      }

      queue.push({ row: nr, col: nc });
    }
  }

  // Fallback if enclosed: take an adjacent walkable tile that gets closer without teleporting
  let bestFallback = null;
  let bestDist = startDist;
  for (const [dr, dc] of ORTHO_WALK_DIRS) {
    const nr = fromRow + dr;
    const nc = fromCol + dc;
    if (!isWalkableCafeTile(grid, nr, nc)) continue;
    const d = manhattanDist(nr, nc, targetRow, targetCol);
    if (d < bestDist) {
      bestDist = d;
      bestFallback = { row: nr, col: nc, arrived: stopAdjacent ? d <= 1 : d === 0 };
    }
  }
  return bestFallback || { row: fromRow, col: fromCol, arrived: false };
}

/**
 * Shortest-path BFS from (fromRow, fromCol) to ANY walkable goal tile in goalSpots.
 * Used for connected-table waiter delivery so waiters route to the nearest
 * accessible side of any table in a connected group without getting stuck.
 */
function findNextBfsStepToAnyTarget(grid, fromRow, fromCol, goalSpots = []) {
  if (!isValidCafeCoord(fromRow, fromCol) || goalSpots.length === 0) {
    return { row: fromRow, col: fromCol, arrived: false, reachable: false, distance: Infinity, spot: null };
  }

  const goalByKey = new Map();
  for (const spot of goalSpots) {
    if (isWalkableCafeTile(grid, spot.row, spot.col)) {
      goalByKey.set(`${spot.row},${spot.col}`, spot);
    }
  }
  if (goalByKey.size === 0) {
    return { row: fromRow, col: fromCol, arrived: false, reachable: false, distance: Infinity, spot: null };
  }

  const startKey = `${fromRow},${fromCol}`;
  if (goalByKey.has(startKey)) {
    return {
      row: fromRow,
      col: fromCol,
      arrived: true,
      reachable: true,
      distance: 0,
      spot: goalByKey.get(startKey),
    };
  }

  const visited = new Set([startKey]);
  const firstStep = new Map();
  const queue = [{ row: fromRow, col: fromCol, dist: 0 }];

  while (queue.length > 0) {
    const curr = queue.shift();
    for (const [dr, dc] of ORTHO_WALK_DIRS) {
      const nr = curr.row + dr;
      const nc = curr.col + dc;
      if (!isWalkableCafeTile(grid, nr, nc)) continue;
      const nKey = `${nr},${nc}`;
      if (visited.has(nKey)) continue;

      visited.add(nKey);
      const initialMove =
        curr.row === fromRow && curr.col === fromCol
          ? { row: nr, col: nc }
          : firstStep.get(`${curr.row},${curr.col}`);
      firstStep.set(nKey, initialMove);

      if (goalByKey.has(nKey)) {
        const nextCell = initialMove || { row: nr, col: nc };
        const nextKey = `${nextCell.row},${nextCell.col}`;
        const arrivedSpot = goalByKey.get(nextKey) || null;
        return {
          row: nextCell.row,
          col: nextCell.col,
          arrived: Boolean(arrivedSpot),
          reachable: true,
          distance: curr.dist + 1,
          spot: arrivedSpot || goalByKey.get(nKey),
        };
      }

      queue.push({ row: nr, col: nc, dist: curr.dist + 1 });
    }
  }

  return { row: fromRow, col: fromCol, arrived: false, reachable: false, distance: Infinity, spot: null };
}

const APPLIANCE_FACING_CYCLE = ['N', 'E', 'S', 'W'];

/**
 * Tile the chef stands on to work an appliance: the tile it faces (in front),
 * or the nearest open side if that front tile is blocked.
 */
function getApplianceStandTile(grid, appRow, appCol, fromRow, fromCol) {
  const facing = grid[appRow]?.[appCol]?.facing || 'S';
  const start = APPLIANCE_FACING_CYCLE.indexOf(facing);
  const origin = start === -1 ? 2 : start;
  const order = [0, 1, 3, 2].map((offset) => APPLIANCE_FACING_CYCLE[(origin + offset) % 4]);
  const options = [];
  order.forEach((face, index) => {
    const tile = getAdjacentTile(appRow, appCol, face);
    if (!tile || !isWalkableCafeTile(grid, tile.row, tile.col)) return;
    options.push({
      row: tile.row,
      col: tile.col,
      applianceRow: appRow,
      applianceCol: appCol,
      inFront: index === 0,
    });
  });
  if (options.length === 0) return null;
  const front = options.find((option) => option.inFront);
  if (front) return front;
  return [...options].sort(
    (a, b) =>
      manhattanDist(fromRow, fromCol, a.row, a.col) - manhattanDist(fromRow, fromCol, b.row, b.col)
  )[0];
}

function listApplianceStations(grid, fromRow, fromCol, predicate) {
  const stations = [];
  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) {
      const cell = grid[r]?.[c];
      if (!cell?.applianceState || !APPLIANCE_TYPES.includes(cell.objectType)) continue;
      if (predicate && !predicate(cell, r, c)) continue;
      const stand = getApplianceStandTile(grid, r, c, fromRow, fromCol);
      if (!stand) continue;
      stations.push({ row: r, col: c, cell, stand });
    }
  }
  stations.sort(
    (a, b) =>
      manhattanDist(fromRow, fromCol, a.stand.row, a.stand.col) -
      manhattanDist(fromRow, fromCol, b.stand.row, b.stand.col)
  );
  return stations;
}

function pickPatrolWaypoint(grid, staffIndex, tickNow, seedOffset = 0) {
  const openTiles = [];
  for (let r = 2; r < GRID_SIZE - 1; r += 1) {
    for (let c = 2; c < GRID_SIZE - 1; c += 1) {
      if (isWalkableCafeTile(grid, r, c)) {
        openTiles.push({ row: r, col: c });
      }
    }
  }
  if (openTiles.length === 0) return null;
  const bucket = Math.floor(tickNow / 9000) + staffIndex * 7 + seedOffset;
  return openTiles[bucket % openTiles.length];
}

function getFoodCategory(recipe) {
  if (recipe?.appliance === 'coffee_machine' || recipe?.fantasyType === 'cauldron_brews') {
    return 'coffee';
  }
  if (recipe?.fantasyType === 'patisserie') return 'pastry';
  return recipe?.fantasyType === 'hearthcraft' ? 'dish' : 'pantry';
}

const FOOD_CATEGORY_ORDER = ['pastry', 'coffee', 'dish', 'pantry'];

function sortFoodSlots(slots) {
  const groupedSlots = new Map(FOOD_CATEGORY_ORDER.map((category) => [category, []]));
  const otherSlots = [];
  for (const slot of slots) {
    const categorySlots = groupedSlots.get(slot.category);
    if (categorySlots) categorySlots.push(slot);
    else otherSlots.push(slot);
  }

  for (const categorySlots of groupedSlots.values()) {
    categorySlots.sort((a, b) => String(a.recipeId).localeCompare(String(b.recipeId)));
  }
  otherSlots.sort(
    (a, b) =>
      String(a.category).localeCompare(String(b.category)) ||
      String(a.recipeId).localeCompare(String(b.recipeId))
  );

  const sortedSlots = [];
  // Round-robin categories so brewed drinks cannot fill the tray before pastries.
  let hasMoreSlots = true;
  while (hasMoreSlots) {
    hasMoreSlots = false;
    for (const category of FOOD_CATEGORY_ORDER) {
      const nextSlot = groupedSlots.get(category).shift();
      if (nextSlot) {
        sortedSlots.push(nextSlot);
        hasMoreSlots = true;
      }
    }
  }
  return [...sortedSlots, ...otherSlots];
}

function normalizeFoodSlot(slot, recipes) {
  const recipe = recipes.find((entry) => entry.id === slot.recipeId);
  return recipe ? { ...slot, category: getFoodCategory(recipe) } : slot;
}

const OPPOSITE_FACING = { N: 'S', S: 'N', E: 'W', W: 'E' };

/**
 * The counter artwork's front is opposite the grid-facing delta. The south
 * service tile (chef and cashier) is on the artwork's back; the north service
 * tile (waiters and guests) is directly in front. Side tiles are never used.
 */
function getCounterServiceTile(grid, counterRow, counterCol, side) {
  const facing = grid[counterRow]?.[counterCol]?.facing || 'S';
  const direction = side === 'south' ? OPPOSITE_FACING[facing] || 'N' : facing;
  const tile = getAdjacentTile(counterRow, counterCol, direction);
  if (!tile || !isWalkableCafeTile(grid, tile.row, tile.col)) return null;
  return { row: tile.row, col: tile.col, counterRow, counterCol };
}

function getCounterSouthTile(grid, counterRow, counterCol) {
  return getCounterServiceTile(grid, counterRow, counterCol, 'south');
}

function listCounterServiceTiles(grid, side) {
  const spots = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r]?.[c]?.objectType !== 'counter') continue;
      const spot = getCounterServiceTile(grid, r, c, side);
      if (spot) spots.push(spot);
    }
  }
  return spots;
}

function findNearestCounterServiceTile(grid, fromRow, fromCol, side, predicate = null) {
  let best = null;
  let bestDist = Infinity;
  for (const spot of listCounterServiceTiles(grid, side)) {
    const counter = grid[spot.counterRow][spot.counterCol];
    if (predicate && !predicate(counter, spot.counterRow, spot.counterCol)) continue;
    const distance = manhattanDist(fromRow, fromCol, spot.row, spot.col);
    if (distance < bestDist) {
      bestDist = distance;
      best = spot;
    }
  }
  return best;
}

function findNearestCounterSouthTile(grid, fromRow, fromCol, predicate = null) {
  return findNearestCounterServiceTile(grid, fromRow, fromCol, 'south', predicate);
}

function findNearestCounterNorthTile(grid, fromRow, fromCol, predicate = null) {
  return findNearestCounterServiceTile(grid, fromRow, fromCol, 'north', predicate);
}

/**
 * Picks a free tile on the north side of a counter for a guest to pay at.
 * Guests spread across every counter: tiles already claimed by another
 * queuing or paying guest are skipped.
 */
function findCounterQueueTile(grid, customers = [], customerId = null) {
  const claimedTiles = new Set(
    customers
      .filter(
        (customer) =>
          customer.id !== customerId &&
          (customer.state === 'queuing_counter' || customer.state === 'paying')
      )
      .map((customer) =>
        customer.state === 'paying'
          ? `${customer.row},${customer.col}`
          : `${customer.targetRow},${customer.targetCol}`
      )
  );
  const freeSpots = listCounterServiceTiles(grid, 'north').filter(
    (spot) => !claimedTiles.has(`${spot.row},${spot.col}`)
  );
  if (freeSpots.length === 0) return null;
  return freeSpots[Math.floor(Math.random() * freeSpots.length)];
}

function addCounterFood(grid, row, col, recipe, quantity) {
  if (!recipe || quantity <= 0) return grid;
  const foodSlots = grid[row]?.[col]?.counterState?.foodSlots || [];
  const category = getFoodCategory(recipe);
  const existingSlot = foodSlots.find(
    (slot) => slot.category === category && slot.recipeId === recipe.id
  );
  const nextFoodSlots = sortFoodSlots(existingSlot
    ? foodSlots.map((slot) =>
        slot === existingSlot ? { ...slot, quantity: slot.quantity + quantity } : slot
      )
    : [...foodSlots, { category, recipeId: recipe.id, quantity }]);
  return grid.map((gridRow, rowIndex) =>
    rowIndex === row
      ? gridRow.map((cell, colIndex) =>
          colIndex === col
            ? { ...cell, counterState: { foodSlots: nextFoodSlots } }
            : cell
        )
      : gridRow
  );
}

function pickCustomerOrderRecipe(recipes, grid, inventory) {
  const unlocked = (recipes || []).filter((r) => r.unlocked);
  if (unlocked.length === 0) return null;

  const placedAppliances = new Set(
    (grid || [])
      .flat()
      .filter((cell) => cell?.objectType && APPLIANCE_TYPES.includes(cell.objectType))
      .map((cell) => cell.objectType)
  );
  const ingMap = new Map(
    (inventory?.ingredients || []).map((item) => [item.id, Number(item.qty) || 0])
  );
  const hasIngredientsFor = (recipe) =>
    Object.entries(recipe.ingredients || {}).every(
      ([ingId, reqQty]) => (ingMap.get(ingId) || 0) >= reqQty
    );

  const placedAndStocked = unlocked.filter(
    (r) => placedAppliances.has(r.appliance) && hasIngredientsFor(r)
  );
  if (placedAndStocked.length > 0) {
    return placedAndStocked[Math.floor(Math.random() * placedAndStocked.length)];
  }
  const placedOnly = unlocked.filter((r) => placedAppliances.has(r.appliance));
  if (placedOnly.length > 0) {
    return placedOnly[Math.floor(Math.random() * placedOnly.length)];
  }
  return unlocked[Math.floor(Math.random() * unlocked.length)];
}

function consumeRecipeIngredients(inventory, recipe) {
  if (!recipe?.ingredients) return { ok: true, inventory };
  const ingList = inventory?.ingredients || [];
  const missing = Object.entries(recipe.ingredients).some(([ingId, reqQty]) => {
    const found = ingList.find((item) => item.id === ingId);
    return !found || (Number(found.qty) || 0) < reqQty;
  });
  if (missing) return { ok: false, inventory };
  return {
    ok: true,
    inventory: {
      ...inventory,
      ingredients: ingList.map((item) => {
        const used = recipe.ingredients[item.id] || 0;
        return used > 0 ? { ...item, qty: Math.max(0, item.qty - used) } : item;
      }),
    },
  };
}

function takeOneFromCounterFood(grid, row, col, recipeId) {
  const cell = grid[row]?.[col];
  const slots = cell?.counterState?.foodSlots || [];
  let took = false;
  const nextSlots = [];
  for (const slot of slots) {
    if (!took && slot.recipeId === recipeId && slot.quantity > 0) {
      took = true;
      if (slot.quantity - 1 > 0) {
        nextSlots.push({ ...slot, quantity: slot.quantity - 1 });
      }
    } else if (slot.quantity > 0) {
      nextSlots.push(slot);
    }
  }
  if (!took) return { took: false, grid };
  return { took: true, grid: setCounterFoodSlots(grid, row, col, nextSlots) };
}

function setCounterFoodSlots(grid, row, col, foodSlots) {
  return grid.map((gridRow, rowIndex) =>
    rowIndex === row
      ? gridRow.map((cell, colIndex) =>
          colIndex === col
            ? { ...cell, counterState: { foodSlots } }
            : cell
        )
      : gridRow
  );
}

function findAllValidChairs(grid) {
  const chairs = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (isChairValid(grid, r, c)) {
        chairs.push({ row: r, col: c });
      }
    }
  }
  return chairs;
}

function countSatchelItems(inventory) {
  const sum = (arr = []) => arr.reduce((acc, item) => acc + (item.qty || 0), 0);
  return sum(inventory.ingredients) + sum(inventory.seeds) + sum(inventory.runes);
}

function getPersistentGameState(state) {
  return {
    ...state,
    customers: [],
    orderTickets: [],
    customerSpawnSeq: 0,
    floatingPopups: [],
    activityLog: [],
    lastCookResult: null,
    lastApothecaryResult: null,
  };
}

function applyDemoUnlocks(gameState) {
  const nowTs = Date.now();
  const nextDiscoveries = { ...(gameState.firstDiscoveries || {}) };

  for (const recipe of gameState.recipes || []) {
    if (!nextDiscoveries[recipe.id]) {
      nextDiscoveries[recipe.id] = {
        discoveredAt: nowTs,
        bonusGold: recipe.firstDiscoveryGold || 0,
        bonusRep: recipe.firstDiscoveryRep || 0,
      };
    }
  }
  for (const ing of Object.values(INGREDIENT_CATALOG)) {
    if (!nextDiscoveries[ing.id]) {
      nextDiscoveries[ing.id] = { discoveredAt: nowTs };
    }
  }
  for (const formula of CAULDRON_FORMULAS) {
    if (!nextDiscoveries[formula.id]) {
      nextDiscoveries[formula.id] = { discoveredAt: nowTs };
    }
    const outId = formula.output?.ingredientId || formula.output?.id;
    if (outId && !nextDiscoveries[outId]) {
      nextDiscoveries[outId] = { discoveredAt: nowTs };
    }
  }
  for (const formula of RUNE_ALTAR_FORMULAS) {
    if (!nextDiscoveries[formula.id]) {
      nextDiscoveries[formula.id] = { discoveredAt: nowTs };
    }
    if (formula.output?.id && !nextDiscoveries[formula.output.id]) {
      nextDiscoveries[formula.output.id] = {
        discoveredAt: nowTs,
        bonusGold: formula.firstDiscoveryGold || 0,
        bonusRep: formula.firstDiscoveryRep || 0,
      };
    }
  }

  const unlockedRecipes = (gameState.recipes || []).map((recipe) => ({
    ...recipe,
    unlocked: true,
  }));

  return {
    ...gameState,
    devUnlocksActive: true,
    recipes: unlockedRecipes,
    firstDiscoveries: nextDiscoveries,
    stats: {
      ...(gameState.stats || {}),
      recipesDiscovered: Math.max(gameState.stats?.recipesDiscovered || 0, unlockedRecipes.length),
    },
  };
}

export function GameProvider({ children, initialState, isAdmin = false, hasDevAccess = false }) {
  const canUseDevTools = Boolean(isAdmin || hasDevAccess);
  const [state, setState] = useState(() => {
    const base = initialState ? migrateSavedState(initialState) : loadSavedState();
    if (isAdmin) return applyDemoUnlocks(base);
    return {
      ...base,
      devUnlocksActive: Boolean(canUseDevTools && base.devUnlocksActive),
      recipes: (base.recipes || []).map((recipe) => ({
        ...recipe,
        unlocked: Boolean(base.firstDiscoveries?.[recipe.id]),
      })),
    };
  });
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState(null);
  const [activeDialogue, setActiveDialogue] = useState(null);
  const [lastPlacedKey, setLastPlacedKey] = useState(null);
  const lastGardenSyncAtRef = useRef(0);
  const lastPollinatorWaterAtRef = useRef(0);
  const lastPersistedStateRef = useRef('');
  const simTickRef = useRef(0);
  const passiveCafeIncomeElapsedMsRef = useRef(0);

  const pushToast = useCallback((message, tone = 'amber') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  const openDialogue = useCallback((dialogue) => {
    if (!dialogue || !dialogue.lines?.length) return;
    setActiveDialogue({ id: Date.now(), ...dialogue });
  }, []);

  const closeDialogue = useCallback(() => {
    setActiveDialogue(null);
  }, []);

  const saveGameState = useCallback((keepalive = false, gameState = state) => {
    return saveGameStateRpc(getPersistentGameState(gameState), { keepalive });
  }, [state]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  // Persist to localStorage (strip transient floatingPopups)
  useEffect(() => {
    if (initialState) return;
    try {
      const toSave = { ...state, floatingPopups: [], activityLog: [] };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [state]);

  useEffect(() => {
    const persistentState = getPersistentGameState(state);
    const serializedState = JSON.stringify(persistentState);
    if (serializedState === lastPersistedStateRef.current) return undefined;

    const save = (keepalive = false) => {
      saveGameState(keepalive)
        .then((response) => {
          if (Number.isFinite(Number(response.platinum_coins))) {
            setState((current) => current.player.platinumCoins === Number(response.platinum_coins) ? current : {
              ...current,
              player: { ...current.player, platinumCoins: Number(response.platinum_coins) },
            });
          }
          lastPersistedStateRef.current = serializedState;
        })
        .catch((error) => {
          lastPersistedStateRef.current = '';
          if (keepalive) {
            if (import.meta.env.DEV) {
              console.warn('Could not save game state before leaving:', error?.message || 'Unknown error');
            }
          } else {
            pushToast(error.message || 'Could not save game state.', 'rose');
          }
        });
    };

    const timer = setTimeout(() => save(), 500);
    const onPageHide = () => save(true);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [pushToast, saveGameState, state]);

  // 1-second live tick for cooking countdowns & market restock display
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (state.cafeOpen === false) return undefined;

    let lastAccruedAt = Date.now();
    const interval = setInterval(() => {
      const nowTs = Date.now();
      passiveCafeIncomeElapsedMsRef.current += nowTs - lastAccruedAt;
      lastAccruedAt = nowTs;

      const earnedMinutes = Math.floor(
        passiveCafeIncomeElapsedMsRef.current / PASSIVE_CAFE_INCOME_INTERVAL_MS
      );
      if (earnedMinutes === 0) return;

      passiveCafeIncomeElapsedMsRef.current -= earnedMinutes * PASSIVE_CAFE_INCOME_INTERVAL_MS;
      const passiveGold = earnedMinutes * PASSIVE_CAFE_INCOME_GOLD_PER_MINUTE;
      // Passive income used to land silently, so gold jumped with no explanation.
      pushToast(`Café income +${passiveGold}G`, 'emerald');
      setState((prev) => ({
        ...prev,
        activityLog: appendActivityLog(prev.activityLog, `Café income +${passiveGold}G`, nowTs),
        player: {
          ...prev.player,
          gold: prev.player.gold + passiveGold,
        },
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, [pushToast, state.cafeOpen]);

  // Unified Café Simulation & Market Restock Tick (every 1.5s)
  useEffect(() => {
    const simInterval = setInterval(() => {
      const tickNow = Date.now();
      const simTick = ++simTickRef.current;
      setState((prev) => {
        const isCafeOpen = prev.cafeOpen !== false;
        let nextGrid = prev.grid;
        let nextPlayer = prev.player;
        let nextSparkles = prev.sparkles;
        let nextStats = prev.stats;
        let nextCafeStock = prev.cafeStock || {};
        let nextCafeSales = prev.recentCafeSales || [];
        let nextActivityLog = prev.activityLog || [];
        let nextGardenTiles = prev.gardenTiles || {};
        let nextRoster = prev.staffRoster;
        let nextCustomers = [...(prev.customers || [])];
        let nextOrderTickets = [...(prev.orderTickets || [])];
        let nextCustomerSpawnSeq = Number(prev.customerSpawnSeq) || 0;
        let nextPopups = (prev.floatingPopups || []).filter((p) => p.expiresAt > tickNow);
        let nextMarket = prev.market;
        let nextCleanliness = normalizeCleanliness(prev.workstationCleanliness);

        if (tickNow - lastGardenSyncAtRef.current >= 15_000) {
          lastGardenSyncAtRef.current = tickNow;
          nextGardenTiles = syncLocalGardenOvergrowth(nextGardenTiles, tickNow);
        }

        const ecoStatus = getGardenEcosystemStatus(nextGardenTiles, prev.inventory?.seeds, tickNow);
        if (ecoStatus.active && tickNow - lastPollinatorWaterAtRef.current >= 60_000) {
          lastPollinatorWaterAtRef.current = tickNow;
          const dryEntry = Object.entries(nextGardenTiles).find(
            ([, t]) => t?.soilState === 'planted' && !t.isWatered && t.harvestAt && t.harvestAt > tickNow
          );
          if (dryEntry) {
            const [dryKey, dryTile] = dryEntry;
            const rem = Math.max(0, dryTile.harvestAt - tickNow);
            nextGardenTiles = {
              ...nextGardenTiles,
              [dryKey]: {
                ...dryTile,
                isWatered: true,
                harvestAt: tickNow + Math.floor(rem * 0.75),
              },
            };
          }
        }

        let nextInventory = prev.inventory;
        const activePerishables = (nextInventory.ingredients || []).filter(
          (item) => (item.qty || 0) > 0 && item.requiresCold && item.storage !== 'fridge'
        );
        if (activePerishables.length > 0) {
          let newSpoiled = [...(nextInventory.spoiled || [])];
          const updatedIngredients = nextInventory.ingredients.map((item) => {
            if ((item.qty || 0) <= 0 || !item.requiresCold || item.storage === 'fridge') return item;
            if (!item.expiresAt) {
              return { ...item, expiresAt: tickNow + SPOIL_DURATION_MS, freshness: 100 };
            }
            const remaining = item.expiresAt - tickNow;
            if (remaining <= 0) {
              newSpoiled.push({
                id: `spoiled_${item.id}_${tickNow}`,
                originalId: item.id,
                name: `Spoiled ${item.name}`,
                icon: '🦠',
                qty: item.qty,
                storage: item.storage || 'basket',
              });
              return { ...item, qty: 0, freshness: 100, expiresAt: null };
            }
            return {
              ...item,
              freshness: Math.max(0, Math.round((remaining / SPOIL_DURATION_MS) * 100)),
            };
          });
          nextInventory = {
            ...nextInventory,
            ingredients: updatedIngredients,
            spoiled: newSpoiled,
          };
        }

        const addPopup = (row, col, text, tone = 'emerald') => {
          nextPopups = [
            ...nextPopups.slice(-7),
            {
              id: `pop_${tickNow}_${Math.random().toString(36).slice(2, 6)}`,
              row,
              col,
              text,
              tone,
              expiresAt: tickNow + 2400,
            },
          ];
        };

        const addStaffTips = (staffId, tipAmount, nextStatus) => {
          nextRoster = nextRoster.map((m) => {
            if (m.id !== staffId) return m;
            const maxStam = m.maxStamina || 100;
            const nextStamina = +Math.max(0, (m.stamina ?? maxStam) - 2).toFixed(2);
            const hitLowStamina = nextStamina <= Math.round(maxStam * OVERWORK_STAMINA_RATIO);
            const updated = applyStaffXpAndLevel(
              {
                ...m,
                status: nextStatus,
                tasksCompleted: m.tasksCompleted + 1,
                stamina: nextStamina,
                overworked: Boolean(m.overworked || hitLowStamina),
              },
              12
            );
            const dynamicCap = getStaffTipsCap(updated);
            return {
              ...updated,
              tipsCap: dynamicCap,
              tipsEarned: Math.min(dynamicCap, (updated.tipsEarned || 0) + Math.max(0, tipAmount)),
            };
          });
        };

        const canStaffMoveThisTick = (member) => !member?.overworked || simTick % 2 === 0;

        // 0) Advance Staff Rest Countdowns & Overwork Fatigue
        const assignedStaffIds = getAssignedStaffIds(prev.staffSlots || {});
        nextRoster = nextRoster.map((member) => {
          if (!member.hired) return member;
          if (member.status === 'Resting' && member.restEndsAt) {
            if (tickNow >= member.restEndsAt) {
              return {
                ...member,
                stamina: member.maxStamina,
                overworked: false,
                workedMs: 0,
                restStartedAt: null,
                restEndsAt: null,
                restStartStamina: null,
                checkoutJob: null,
                status: assignedStaffIds.includes(member.id) ? 'Working' : 'Ready',
              };
            }
            const startAt = member.restStartedAt || (member.restEndsAt - getStaffRestDurationMs(member));
            const duration = Math.max(1000, member.restEndsAt - startAt);
            const progress = Math.max(0, Math.min(1, (tickNow - startAt) / duration));
            const startStamina = member.restStartStamina ?? member.stamina ?? 0;
            const recoveredStamina = Math.round(startStamina + (member.maxStamina - startStamina) * progress);
            return {
              ...member,
              stamina: Math.max(member.stamina ?? 0, Math.min(member.maxStamina, recoveredStamina)),
            };
          }

          if (isCafeOpen && assignedStaffIds.includes(member.id) && member.status !== 'Resting') {
            const nextWorkedMs = (member.workedMs || 0) + SIM_TICK_MS;
            const maxStam = member.maxStamina || 100;
            const thresholdMs = getOverworkThresholdMs(member);
            const passiveDrain = (maxStam * SIM_TICK_MS) / Math.max(SIM_TICK_MS, thresholdMs);
            const nextStamina = +Math.max(0, (member.stamina ?? maxStam) - passiveDrain).toFixed(2);
            const becameOverworked =
              !member.overworked &&
              (nextWorkedMs >= thresholdMs ||
                nextStamina <= Math.round(maxStam * OVERWORK_STAMINA_RATIO));
            if (becameOverworked && member.tile) {
              addPopup(member.tile.row, member.tile.col, `${member.name.split(' ')[0]} is Overworked!`, 'rose');
            }
            return {
              ...member,
              stamina: nextStamina,
              workedMs: nextWorkedMs,
              overworked: Boolean(member.overworked || becameOverworked),
            };
          }

          return member;
        });

        const moveStaffMember = (staffId, nextTile, nextStatus) => {
          nextRoster = nextRoster.map((m) =>
            m.id === staffId
              ? {
                  ...m,
                  tile: nextTile || m.tile,
                  status: nextStatus ?? m.status,
                }
              : m
          );
        };

        const setStaffCarrySlots = (staffId, carrySlots) => {
          nextRoster = nextRoster.map((m) =>
            m.id === staffId ? { ...m, carrySlots } : m
          );
        };

        const setStaffCounterTarget = (staffId, counterTarget) => {
          nextRoster = nextRoster.map((m) =>
            m.id === staffId ? { ...m, counterTarget } : m
          );
        };

        const setStaffCheckoutJob = (staffId, checkoutJob, nextStatus, nextTile) => {
          nextRoster = nextRoster.map((m) =>
            m.id === staffId
              ? {
                  ...m,
                  checkoutJob,
                  status: nextStatus ?? m.status,
                  tile: nextTile || m.tile,
                }
              : m
          );
        };

        // 1) Market Restock Timers
        if (nextMarket) {
          let marketChanged = false;
          const updateShelf = (shelf) =>
            shelf.map((slot) => {
              if (slot.restockAt && tickNow >= slot.restockAt) {
                marketChanged = true;
                return { ...slot, stock: slot.maxStock, restockAt: null };
              }
              return slot;
            });

          const updatedTop = updateShelf(nextMarket.topShelf);
          const updatedBottom = updateShelf(nextMarket.bottomShelf);
          let nextGlobalAt = nextMarket.nextGlobalRestockAt;
          let finalTop = updatedTop;

          if (tickNow >= nextGlobalAt) {
            marketChanged = true;
            nextGlobalAt = tickNow + 90_000;
            finalTop = updatedTop.map((slot) => ({
              ...slot,
              stock: slot.maxStock,
              restockAt: null,
            }));
          }

          if (marketChanged) {
            nextMarket = {
              ...nextMarket,
              nextGlobalRestockAt: nextGlobalAt,
              topShelf: finalTop,
              bottomShelf: updatedBottom,
            };
          }
        }

        // Stains are event-driven: a footprint when a customer enters and crumbs
        // after an ordered meal. Opening the café never creates ambient stains.
        const spatial = getCafeSpatialBonuses(prev);

        // 3) Advance Existing Customers
        const counterCount = nextGrid.flat().filter((cell) => cell.objectType === 'counter').length;
        const validChairs = findAllValidChairs(nextGrid);
        const updatedCustomers = [];
        const spawnCustomerStain = (row, col, stainVariant = Math.floor(Math.random() * 4)) => {
          if (
            nextSparkles.length >= 5 ||
            !nextGrid[row]?.[col] ||
            nextGrid[row][col].objectType ||
            nextSparkles.some((stain) => stain.row === row && stain.col === col)
          ) {
            return false;
          }
          const stainId = `sp_${tickNow}_${Math.random().toString(36).slice(2, 5)}`;
          nextSparkles = [...nextSparkles, { id: stainId, row, col, stainVariant }];
          return true;
        };

        for (const cust of nextCustomers) {
          if (cust.state === 'leaving') {
            if (!prev.exitPos) continue;
            const nextPos = findNextBfsStep(
              nextGrid,
              cust.row,
              cust.col,
              prev.exitPos.row,
              prev.exitPos.col,
              { allowOccupiedTarget: true }
            );
            if (nextPos.row === prev.exitPos.row && nextPos.col === prev.exitPos.col) {
              continue;
            }
            updatedCustomers.push({ ...cust, row: nextPos.row, col: nextPos.col });
            continue;
          }

          if (cust.state === 'entering') {
            if (!isCafeOpen) {
              if (prev.exitPos) {
                updatedCustomers.push({
                  ...cust,
                  state: 'leaving',
                  leavingAt: tickNow,
                  thought: 'Closed — see you soon!',
                });
              }
              continue;
            }
            const stillValid = isChairValid(nextGrid, cust.seatRow, cust.seatCol);
            if (!stillValid) continue;
            const nextPos = findNextBfsStep(
              nextGrid,
              cust.row,
              cust.col,
              cust.seatRow,
              cust.seatCol,
              { allowOccupiedTarget: true }
            );
            const enteredTile = nextPos.row !== cust.row || nextPos.col !== cust.col;
            if (enteredTile && !cust.entryStainSpawned) {
              spawnCustomerStain(cust.row, cust.col, 0);
            }
            const entryStainSpawned = Boolean(cust.entryStainSpawned || enteredTile);
            if (nextPos.row === cust.seatRow && nextPos.col === cust.seatCol) {
              const orderRecipe = pickCustomerOrderRecipe(prev.recipes, nextGrid, nextInventory);
              if (orderRecipe) {
                const ticketId = `tkt_${tickNow}_${Math.random().toString(36).slice(2, 6)}`;
                nextOrderTickets.push({
                  id: ticketId,
                  kind: 'dine_in',
                  customerId: cust.id,
                  recipeId: orderRecipe.id,
                  applianceType: orderRecipe.appliance || 'oven',
                  seatRow: cust.seatRow,
                  seatCol: cust.seatCol,
                  status: 'waiting_to_order',
                  claimedByWaiterId: null,
                  claimedByChefId: null,
                  counterRow: null,
                  counterCol: null,
                  applianceRow: null,
                  applianceCol: null,
                  completesAt: null,
                  createdAt: tickNow,
                });
                updatedCustomers.push({
                  ...cust,
                  row: nextPos.row,
                  col: nextPos.col,
                  state: 'waiting_to_order',
                  orderRecipeId: orderRecipe.id,
                  ticketId,
                  thought: `Wants ${orderRecipe.name}`,
                  seatedAt: tickNow,
                  entryStainSpawned,
                });
              } else {
                updatedCustomers.push({
                  ...cust,
                  row: nextPos.row,
                  col: nextPos.col,
                  state: 'seated',
                  seatedAt: tickNow,
                  entryStainSpawned,
                });
              }
            } else {
              updatedCustomers.push({
                ...cust,
                row: nextPos.row,
                col: nextPos.col,
                entryStainSpawned,
              });
            }
            continue;
          }

          if (
            cust.state === 'seated' ||
            cust.state === 'waiting_to_order' ||
            cust.state === 'awaiting_food'
          ) {
            if (!isCafeOpen) {
              nextOrderTickets = nextOrderTickets.filter((t) => t.customerId !== cust.id);
              if (prev.exitPos) {
                updatedCustomers.push({
                  ...cust,
                  state: 'leaving',
                  leavingAt: tickNow,
                  thought: 'Closed — see you soon!',
                });
              }
              continue;
            }
            if (!isChairValid(nextGrid, cust.seatRow, cust.seatCol)) {
              nextOrderTickets = nextOrderTickets.filter((t) => t.customerId !== cust.id);
              continue;
            }
            // Upgrade legacy seated guest into the order ticket pipeline
            if (cust.state === 'seated' && !nextOrderTickets.some((t) => t.customerId === cust.id)) {
              const orderRecipe = pickCustomerOrderRecipe(prev.recipes, nextGrid, nextInventory);
              if (orderRecipe) {
                const ticketId = `tkt_${tickNow}_${Math.random().toString(36).slice(2, 6)}`;
                nextOrderTickets.push({
                  id: ticketId,
                  kind: 'dine_in',
                  customerId: cust.id,
                  recipeId: orderRecipe.id,
                  applianceType: orderRecipe.appliance || 'oven',
                  seatRow: cust.seatRow,
                  seatCol: cust.seatCol,
                  status: 'waiting_to_order',
                  claimedByWaiterId: null,
                  claimedByChefId: null,
                  counterRow: null,
                  counterCol: null,
                  applianceRow: null,
                  applianceCol: null,
                  completesAt: null,
                  createdAt: tickNow,
                });
                updatedCustomers.push({
                  ...cust,
                  state: 'waiting_to_order',
                  orderRecipeId: orderRecipe.id,
                  ticketId,
                  thought: `Wants ${orderRecipe.name}`,
                });
                continue;
              }
            }
            updatedCustomers.push(cust);
            continue;
          }

          if (cust.state === 'eating') {
            const eatDuration = Math.round((cust.eatingDurationMs || 4200) * spatial.speedMultiplier);
            if (tickNow - (cust.eatingAt || tickNow) >= eatDuration) {
              // Flag the guest's table as dirty so seats around it wait for the Maid (or player) to wipe it
              const seatCell = nextGrid[cust.seatRow]?.[cust.seatCol];
              const tablePos = seatCell
                ? getAdjacentTile(cust.seatRow, cust.seatCol, seatCell.facing)
                : null;
              if (tablePos && nextGrid[tablePos.row]?.[tablePos.col]?.objectType === 'table') {
                nextGrid = nextGrid.map((rCells, rIdx) =>
                  rIdx === tablePos.row
                    ? rCells.map((cCell, cIdx) =>
                        cIdx === tablePos.col ? { ...cCell, isDirty: true } : cCell
                      )
                    : rCells
                );
              }
              // Scaled chance (reduced 30% by Welcome Mat) to leave RNG floor stain near seat
              if (nextSparkles.length < 5 && Math.random() < 0.38 * spatial.stainChanceFactor) {
                const crumbRow = Math.min(GRID_SIZE - 1, cust.seatRow + 1);
                spawnCustomerStain(crumbRow, cust.seatCol);
              }
              const counterSpot = findCounterQueueTile(
                nextGrid,
                [...nextCustomers, ...updatedCustomers],
                cust.id
              );
              updatedCustomers.push({
                ...cust,
                state: 'queuing_counter',
                targetRow: counterSpot?.row ?? null,
                targetCol: counterSpot?.col ?? null,
                thought: counterCount === 0 ? 'No Counter! Place a Counter to collect payment' : cust.thought,
              });
            } else {
              updatedCustomers.push(cust);
            }
            continue;
          }

          if (cust.state === 'queuing_counter') {
            if (counterCount === 0) {
              updatedCustomers.push({
                ...cust,
                state: 'paying',
                payingAt: tickNow,
                thought: 'No Counter! Place a Counter to collect payment',
              });
              continue;
            }
            // Keep the counter this guest already chose while its north tile is
            // still valid; otherwise claim any other free counter.
            const othersForQueue = [
              ...updatedCustomers,
              ...nextCustomers.slice(nextCustomers.indexOf(cust) + 1),
            ];
            const keptSpot =
              cust.targetRow != null && cust.targetCol != null
                ? listCounterServiceTiles(nextGrid, 'north').find(
                    (spot) =>
                      spot.row === cust.targetRow &&
                      spot.col === cust.targetCol &&
                      !othersForQueue.some(
                        (other) =>
                          (other.state === 'paying' &&
                            other.row === spot.row &&
                            other.col === spot.col) ||
                          (other.state === 'queuing_counter' &&
                            other.targetRow === spot.row &&
                            other.targetCol === spot.col)
                      )
                  )
                : null;
            const counterSpot =
              keptSpot || findCounterQueueTile(nextGrid, othersForQueue, cust.id);
            if (!counterSpot) {
              updatedCustomers.push({ ...cust, targetRow: null, targetCol: null });
              continue;
            }
            const nextPos = findNextBfsStep(
              nextGrid,
              cust.row,
              cust.col,
              counterSpot.row,
              counterSpot.col
            );
            if (nextPos.row === counterSpot.row && nextPos.col === counterSpot.col) {
              updatedCustomers.push({
                ...cust,
                row: nextPos.row,
                col: nextPos.col,
                targetRow: counterSpot.row,
                targetCol: counterSpot.col,
                state: 'paying',
                payingAt: tickNow,
              });
            } else {
              updatedCustomers.push({
                ...cust,
                row: nextPos.row,
                col: nextPos.col,
                targetRow: counterSpot.row,
                targetCol: counterSpot.col,
              });
            }
            continue;
          }

          updatedCustomers.push(cust);
        }
        nextCustomers = updatedCustomers;

        // 4) Spawn New Forest Critter Customers (only when Café is Open and Entrance & Exit placed)
        const maxGuests = Math.min(validChairs.length, 6);
        if (isCafeOpen && spatial.entranceReady && nextCustomers.length < maxGuests) {
          const spawnChance = Math.min(0.65, 0.22 + validChairs.length * 0.06 + nextPlayer.reputation * 0.003);
          if (Math.random() < spawnChance) {
            const freeChairs = validChairs.filter((ch) => {
              if (nextCustomers.some((c) => c.seatRow === ch.row && c.seatCol === ch.col)) {
                return false;
              }
              const chCell = nextGrid[ch.row]?.[ch.col];
              const tblPos = chCell ? getAdjacentTile(ch.row, ch.col, chCell.facing) : null;
              if (tblPos && nextGrid[tblPos.row]?.[tblPos.col]?.isDirty) {
                return false;
              }
              return true;
            });
            if (freeChairs.length > 0) {
              const chosenChair = freeChairs[Math.floor(Math.random() * freeChairs.length)];
              const priorityId = PRIORITY_CUSTOMER_ORDER[nextCustomerSpawnSeq];
              const critter =
                (priorityId && CUSTOMER_CRITTERS.find((c) => c.id === priorityId)) ||
                CUSTOMER_CRITTERS[Math.floor(Math.random() * CUSTOMER_CRITTERS.length)];
              nextCustomerSpawnSeq += 1;
              nextCustomers.push({
                id: `cust_${tickNow}_${Math.random().toString(36).slice(2, 6)}`,
                critterId: critter.id,
                name: critter.name,
                row: prev.entrancePos.row,
                col: prev.entrancePos.col,
                seatRow: chosenChair.row,
                seatCol: chosenChair.col,
                state: 'entering',
                thought: null,
                purchase: null,
                spawnedAt: tickNow,
              });
            }
          }
        }

        // 5) Active Staff Automation (Tile-by-Tile BFS Pathfinding, No Teleporting)
        const activeMaids = getActiveStaffForRole(nextRoster, prev.staffSlots, 'Maid');
        const activeWaiters = getActiveStaffForRole(nextRoster, prev.staffSlots, 'Waiter');
        const activeCashiers = getActiveStaffForRole(nextRoster, prev.staffSlots, 'Cashier');
        const activeChefs = getActiveStaffForRole(nextRoster, prev.staffSlots, 'Chef');
        const equippedPet = prev.pets.find((p) => p.id === prev.equippedPetId);
        const petRepMult = equippedPet?.bonusType === 'rep' ? 1 + equippedPet.bonusPct / 100 : 1;
        const petGoldPct = equippedPet?.bonusType === 'gold' ? equippedPet.bonusPct : 0;
        const petXpPct = equippedPet?.bonusType === 'xp' ? equippedPet.bonusPct : 0;
        const walkCadence = Math.floor(tickNow / 1500) % 2 === 0;

        // 5a) Maid 3-Tier Hygiene Micro-AI (MAID_SWEEP_TICKS = 3):
        //   Priority 1: Dirty Workstations (dirtLevel >= 70% / cleanliness <= 30% or 0% blocked)
        //   Priority 2: Dirty Tables (isDirty === true, restoring blocked seating)
        //   Priority 3: Floor Stains (nearest walkable floor stain)
        //   Fallback:   Patrol open waypoints while open, or Idle when closed.
        const MAID_SWEEP_TICKS = 3;
        if (activeMaids.length > 0) {
          const claimedWorkstations = new Set();
          const claimedTables = new Set();
          const claimedStainIds = new Set();
          const updateMaid = (maidId, tile, status, sweepJob) => {
            nextRoster = nextRoster.map((member) =>
              member.id === maidId
                ? { ...member, tile: tile || member.tile, status, sweepJob }
                : member
            );
          };
          const awardMaidClean = (maid, maidStats, popupRow, popupCol, label) => {
            playSfx('clean-sweep', prev.settings);
            const gainedGold = maidStats.cleanGold;
            const gainedRep = Math.max(1, Math.round(maidStats.cleanRep * petRepMult));
            nextPlayer = applyProgression(nextPlayer, gainedGold, 5, gainedRep);
            nextStats = { ...nextStats, sparklesCleaned: nextStats.sparklesCleaned + 1 };
            addStaffTips(maid.id, getStaffIncentiveAmount(maid), 'Cleaning');
            addPopup(popupRow, popupCol, `${label} +${gainedGold}G +${gainedRep} Rep!`, 'emerald');
          };

          activeMaids.forEach((maid, maidIdx) => {
            const currTile = maid.tile || { row: 4, col: 5 };
            const maidStats = getStaffEffectiveStats(maid);
            const onStain = (stain) => stain && currTile.row === stain.row && currTile.col === stain.col;
            const job = maid.sweepJob || null;

            // Continue active timed job if Maid is still in position and target is still dirty
            if (job) {
              const jobKind = job.kind || (job.stainId ? 'stain' : null);

              if (jobKind === 'workstation' && job.stationId) {
                const stationDirt = getDirtLevel(getStationCleanliness(nextCleanliness, job.stationId));
                const inPosition =
                  job.targetRow == null ||
                  manhattanDist(currTile.row, currTile.col, job.targetRow, job.targetCol) <= 1;
                if (stationDirt > 0 && inPosition) {
                  claimedWorkstations.add(job.stationId);
                  const ticks = (job.ticks || 0) + 1;
                  if (ticks < MAID_SWEEP_TICKS) {
                    updateMaid(maid.id, currTile, 'Scrubbing', { ...job, ticks });
                    return;
                  }
                  nextCleanliness = { ...nextCleanliness, [job.stationId]: MAX_CLEANLINESS };
                  awardMaidClean(
                    maid,
                    maidStats,
                    job.targetRow ?? currTile.row,
                    job.targetCol ?? currTile.col,
                    `Scrubbed ${WORKSTATION_LABELS[job.stationId]}!`
                  );
                  updateMaid(maid.id, currTile, 'Cleaning', null);
                  return;
                }
              }

              if (jobKind === 'table' && Number.isInteger(job.row) && Number.isInteger(job.col)) {
                const tableCell = nextGrid[job.row]?.[job.col];
                const adjacentToTable =
                  manhattanDist(currTile.row, currTile.col, job.row, job.col) <= 1;
                if (tableCell?.objectType === 'table' && tableCell.isDirty && adjacentToTable) {
                  claimedTables.add(`${job.row},${job.col}`);
                  const ticks = (job.ticks || 0) + 1;
                  if (ticks < MAID_SWEEP_TICKS) {
                    updateMaid(maid.id, currTile, 'Wiping Table', { ...job, ticks });
                    return;
                  }
                  nextGrid = nextGrid.map((rCells, rIdx) =>
                    rIdx === job.row
                      ? rCells.map((cCell, cIdx) =>
                          cIdx === job.col ? { ...cCell, isDirty: false } : cCell
                        )
                      : rCells
                  );
                  awardMaidClean(maid, maidStats, job.row, job.col, 'Table Wiped!');
                  updateMaid(maid.id, currTile, 'Cleaning', null);
                  return;
                }
              }

              if (jobKind === 'stain' && job.stainId) {
                const activeSweep = nextSparkles.find((stain) => stain.id === job.stainId);
                if (activeSweep && onStain(activeSweep)) {
                  claimedStainIds.add(activeSweep.id);
                  const ticks = (job.ticks || 0) + 1;
                  if (ticks < MAID_SWEEP_TICKS) {
                    updateMaid(maid.id, currTile, 'Sweeping', {
                      kind: 'stain',
                      stainId: activeSweep.id,
                      ticks,
                    });
                    return;
                  }
                  nextSparkles = nextSparkles.filter((stain) => stain.id !== activeSweep.id);
                  awardMaidClean(maid, maidStats, activeSweep.row, activeSweep.col, 'Spotless!');
                  updateMaid(maid.id, currTile, 'Cleaning', null);
                  return;
                }
              }
            }

            // Priority 1 — Dirty Workstations (dirtLevel >= 70% or 100% blocked)
            const dirtyWorkstations = WORKSTATION_IDS
              .map((stationId) => ({
                stationId,
                dirtLevel: getDirtLevel(getStationCleanliness(nextCleanliness, stationId)),
                applianceType: WORKSTATION_APPLIANCE[stationId],
              }))
              .filter(
                (entry) =>
                  entry.dirtLevel >= MAID_WORKSTATION_DIRT_THRESHOLD &&
                  !claimedWorkstations.has(entry.stationId)
              )
              .sort((a, b) => b.dirtLevel - a.dirtLevel);

            for (const dirtyWs of dirtyWorkstations) {
              if (dirtyWs.applianceType) {
                const stations = listApplianceStations(
                  nextGrid,
                  currTile.row,
                  currTile.col,
                  (cell) => cell.objectType === dirtyWs.applianceType
                );
                const targetApp = stations[0];
                if (targetApp) {
                  claimedWorkstations.add(dirtyWs.stationId);
                  if (manhattanDist(currTile.row, currTile.col, targetApp.row, targetApp.col) <= 1) {
                    updateMaid(maid.id, currTile, 'Scrubbing', {
                      kind: 'workstation',
                      stationId: dirtyWs.stationId,
                      targetRow: targetApp.row,
                      targetCol: targetApp.col,
                      ticks: 1,
                    });
                    return;
                  }
                  if (!canStaffMoveThisTick(maid)) {
                    updateMaid(maid.id, currTile, 'Walking to Scrub', null);
                    return;
                  }
                  const step = findNextBfsStep(
                    nextGrid,
                    currTile.row,
                    currTile.col,
                    targetApp.stand.row,
                    targetApp.stand.col
                  );
                  updateMaid(maid.id, { row: step.row, col: step.col }, 'Walking to Scrub', null);
                  return;
                }
              }

              // Unplaced workstation (e.g., Rune Altar) — scrub in place so production never deadlocks
              claimedWorkstations.add(dirtyWs.stationId);
              updateMaid(maid.id, currTile, 'Scrubbing', {
                kind: 'workstation',
                stationId: dirtyWs.stationId,
                targetRow: null,
                targetCol: null,
                ticks: 1,
              });
              return;
            }

            // Priority 2 — Dirty Tables (restore seating capacity)
            const dirtyTables = [];
            for (let r = 0; r < GRID_SIZE; r += 1) {
              for (let c = 0; c < GRID_SIZE; c += 1) {
                const cell = nextGrid[r]?.[c];
                if (cell?.objectType === 'table' && cell.isDirty && !claimedTables.has(`${r},${c}`)) {
                  dirtyTables.push({ row: r, col: c });
                }
              }
            }
            if (dirtyTables.length > 0) {
              const targetTable = [...dirtyTables].sort(
                (a, b) =>
                  manhattanDist(currTile.row, currTile.col, a.row, a.col) -
                  manhattanDist(currTile.row, currTile.col, b.row, b.col)
              )[0];
              claimedTables.add(`${targetTable.row},${targetTable.col}`);
              if (manhattanDist(currTile.row, currTile.col, targetTable.row, targetTable.col) <= 1) {
                updateMaid(maid.id, currTile, 'Wiping Table', {
                  kind: 'table',
                  row: targetTable.row,
                  col: targetTable.col,
                  ticks: 1,
                });
                return;
              }
              if (!canStaffMoveThisTick(maid)) {
                updateMaid(maid.id, currTile, 'Walking to Table', null);
                return;
              }
              const step = findNextBfsStep(
                nextGrid,
                currTile.row,
                currTile.col,
                targetTable.row,
                targetTable.col,
                { stopAdjacent: true }
              );
              updateMaid(maid.id, { row: step.row, col: step.col }, 'Walking to Table', null);
              return;
            }

            // Priority 3 — Floor Stains (protect room hygiene & reputation)
            const availableStains = nextSparkles.filter(
              (stain) =>
                !claimedStainIds.has(stain.id) &&
                isWalkableCafeTile(nextGrid, stain.row, stain.col)
            );
            if (availableStains.length === 0) {
              if (!isCafeOpen) {
                updateMaid(maid.id, currTile, 'Idle', null);
                return;
              }
              if (walkCadence && canStaffMoveThisTick(maid)) {
                const patrolTarget = pickPatrolWaypoint(nextGrid, maidIdx, tickNow, 3);
                if (patrolTarget) {
                  const step = findNextBfsStep(
                    nextGrid,
                    currTile.row,
                    currTile.col,
                    patrolTarget.row,
                    patrolTarget.col
                  );
                  updateMaid(maid.id, { row: step.row, col: step.col }, 'Patrolling', null);
                  return;
                }
              }
              updateMaid(
                maid.id,
                currTile,
                maid.status === 'Sweeping' || maid.status === 'Scrubbing' || maid.status === 'Wiping Table'
                  ? 'Patrolling'
                  : maid.status,
                null
              );
              return;
            }

            const targetStain = [...availableStains].sort(
              (a, b) =>
                manhattanDist(currTile.row, currTile.col, a.row, a.col) -
                manhattanDist(currTile.row, currTile.col, b.row, b.col)
            )[0];
            claimedStainIds.add(targetStain.id);

            if (onStain(targetStain)) {
              updateMaid(maid.id, currTile, 'Sweeping', {
                kind: 'stain',
                stainId: targetStain.id,
                ticks: 1,
              });
              return;
            }

            if (!canStaffMoveThisTick(maid)) {
              updateMaid(maid.id, currTile, 'Walking', null);
              return;
            }

            const step = findNextBfsStep(
              nextGrid,
              currTile.row,
              currTile.col,
              targetStain.row,
              targetStain.col
            );
            if (step.row === currTile.row && step.col === currTile.col) {
              claimedStainIds.add(targetStain.id);
              updateMaid(maid.id, currTile, 'Walking', null);
              return;
            }
            updateMaid(maid.id, { row: step.row, col: step.col }, 'Walking', null);
          });
        }

        // Move legacy and manually stocked items onto the physical counters.
        if (counterCount > 0) {
          for (const [recipeId, quantity] of Object.entries(nextCafeStock)) {
            const recipe = prev.recipes.find((entry) => entry.id === recipeId);
            const counter = findNearestCounterSouthTile(nextGrid, 0, 0);
            if (recipe && quantity > 0 && counter) {
              nextGrid = addCounterFood(
                nextGrid,
                counter.counterRow,
                counter.counterCol,
                recipe,
                quantity
              );
              nextCafeStock = { ...nextCafeStock, [recipeId]: 0 };
            }
          }
        }

        // Prune orphaned dine-in tickets if their customer left or was removed
        const liveCustomerIds = new Set(nextCustomers.map((c) => c.id));
        nextOrderTickets = nextOrderTickets.filter(
          (t) => t.kind !== 'dine_in' || liveCustomerIds.has(t.customerId)
        );
        const updateTicket = (ticketId, patch) => {
          nextOrderTickets = nextOrderTickets.map((t) =>
            t.id === ticketId ? { ...t, ...patch } : t
          );
        };
        const removeTicket = (ticketId) => {
          nextOrderTickets = nextOrderTickets.filter((t) => t.id !== ticketId);
        };

        // 5b) Chef claims open orderTickets at Counter -> cooks at required Workstation
        // (checking cleanliness & deducting ingredients) -> increments dirtiness ->
        // drops finished dish on Counter as order_ready. Also handles manual appliance batches.
        const chefIsOnStand = (tile, stand) =>
          !!stand && tile.row === stand.row && tile.col === stand.col;
        const slotIsReady = (slot) => slot.recipeId && slot.completesAt && tickNow >= slot.completesAt;
        const slotIsCooking = (slot) => slot.recipeId && slot.completesAt && tickNow < slot.completesAt;
        const claimedReadyAppliances = new Set();
        const claimedHomeAppliances = new Set();

        activeChefs.forEach((chef) => {
          const currentTile = chef.tile || { row: 1, col: 5 };
          const chefStats = getStaffEffectiveStats(chef);

          // 5b-i) Check if Chef is actively working on an orderTicket
          let myTicket = nextOrderTickets.find(
            (t) =>
              t.claimedByChefId === chef.id &&
              (t.status === 'carrying_to_counter' ||
                t.status === 'cooking' ||
                t.status === 'queued_for_chef')
          );

          // 5b-ii) Claim oldest unclaimed queued_for_chef ticket if Chef is free
          if (!myTicket && (chef.carrySlots || []).length === 0) {
            const openTicket = nextOrderTickets.find(
              (t) => t.status === 'queued_for_chef' && !t.claimedByChefId
            );
            if (openTicket) {
              updateTicket(openTicket.id, { claimedByChefId: chef.id });
              myTicket = { ...openTicket, claimedByChefId: chef.id };
            }
          }

          if (myTicket) {
            const recipe = prev.recipes.find((r) => r.id === myTicket.recipeId);
            if (!recipe) {
              removeTicket(myTicket.id);
            } else if (myTicket.status === 'carrying_to_counter') {
              const counterSpots = listCounterServiceTiles(nextGrid, 'south');
              const counterSpot =
                counterSpots.find(
                  (spot) =>
                    spot.counterRow === myTicket.counterRow &&
                    spot.counterCol === myTicket.counterCol
                ) || counterSpots[0];
              if (!counterSpot) {
                moveStaffMember(chef.id, currentTile, 'Waiting for Counter');
                return;
              }
              const atCounter =
                currentTile.row === counterSpot.row && currentTile.col === counterSpot.col;
              if (!atCounter) {
                if (!canStaffMoveThisTick(chef)) {
                  moveStaffMember(chef.id, currentTile, 'Delivering Order');
                  return;
                }
                const step = findNextBfsStep(
                  nextGrid,
                  currentTile.row,
                  currentTile.col,
                  counterSpot.row,
                  counterSpot.col
                );
                moveStaffMember(chef.id, { row: step.row, col: step.col }, 'Delivering Order');
                return;
              }
              nextGrid = addCounterFood(
                nextGrid,
                counterSpot.counterRow,
                counterSpot.counterCol,
                recipe,
                1
              );
              updateTicket(myTicket.id, {
                status: 'order_ready',
                claimedByChefId: null,
                counterRow: counterSpot.counterRow,
                counterCol: counterSpot.counterCol,
              });
              setStaffCarrySlots(chef.id, []);
              setStaffCounterTarget(chef.id, null);
              addStaffTips(chef.id, getStaffIncentiveAmount(chef), 'Order Ready');
              nextStats = {
                ...nextStats,
                dishesStocked: (nextStats.dishesStocked || 0) + 1,
              };
              addPopup(
                counterSpot.counterRow,
                counterSpot.counterCol,
                `Ready: ${recipe.name}!`,
                'emerald'
              );
              moveStaffMember(chef.id, currentTile, 'Order Ready');
              return;
            } else if (myTicket.status === 'cooking') {
              const linkedWs = APPLIANCE_WORKSTATION[myTicket.applianceType] || null;
              if (linkedWs && getStationCleanliness(nextCleanliness, linkedWs) <= 0) {
                updateTicket(myTicket.id, {
                  completesAt: (myTicket.completesAt || tickNow) + SIM_TICK_MS,
                });
                moveStaffMember(chef.id, currentTile, 'Station Grimy');
                return;
              }
              if (tickNow >= (myTicket.completesAt || 0)) {
                if (linkedWs) {
                  nextCleanliness = adjustCleanliness(
                    nextCleanliness,
                    linkedWs,
                    -GRIME_PER_APPLIANCE_BATCH
                  );
                }
                setStaffCarrySlots(chef.id, [
                  { category: getFoodCategory(recipe), recipeId: recipe.id, quantity: 1 },
                ]);
                updateTicket(myTicket.id, { status: 'carrying_to_counter' });
                moveStaffMember(chef.id, currentTile, 'Delivering Order');
                return;
              }
              moveStaffMember(chef.id, currentTile, 'Cooking');
              return;
            } else if (myTicket.status === 'queued_for_chef') {
              // Walk to required workstation (matching applianceType, fallback to any placed appliance)
              const matchingStations = listApplianceStations(
                nextGrid,
                currentTile.row,
                currentTile.col,
                (cell) => cell.objectType === myTicket.applianceType
              );
              const fallbackStations =
                matchingStations.length > 0
                  ? matchingStations
                  : listApplianceStations(nextGrid, currentTile.row, currentTile.col);
              const targetStation = fallbackStations[0];
              if (!targetStation) {
                moveStaffMember(chef.id, currentTile, 'Need Appliance');
                return;
              }
              if (!chefIsOnStand(currentTile, targetStation.stand)) {
                if (!canStaffMoveThisTick(chef)) {
                  moveStaffMember(chef.id, currentTile, 'Walking to Appliance');
                  return;
                }
                const step = findNextBfsStep(
                  nextGrid,
                  currentTile.row,
                  currentTile.col,
                  targetStation.stand.row,
                  targetStation.stand.col
                );
                moveStaffMember(chef.id, { row: step.row, col: step.col }, 'Walking to Appliance');
                return;
              }
              const stationAppType = nextGrid[targetStation.row]?.[targetStation.col]?.objectType;
              const linkedWs = APPLIANCE_WORKSTATION[stationAppType] || null;
              const wsCleanliness = linkedWs
                ? getStationCleanliness(nextCleanliness, linkedWs)
                : 100;
              if (linkedWs && wsCleanliness <= 0) {
                moveStaffMember(chef.id, currentTile, 'Station Grimy');
                return;
              }
              // Deduct recipe ingredients from Player Inventory
              const ingResult = consumeRecipeIngredients(nextInventory, recipe);
              if (!ingResult.ok) {
                moveStaffMember(chef.id, currentTile, 'Need Ingredients');
                return;
              }
              nextInventory = ingResult.inventory;
              const speedFactor = Math.max(0.5, 1 - (chefStats.cookBonusPct || 0) / 100);
              const cookDurationMs = Math.max(
                2400,
                Math.round(
                  (recipe.durationSec || 6) *
                    1000 *
                    0.45 *
                    speedFactor *
                    getCleanlinessSpeedMultiplier(wsCleanliness)
                )
              );
              updateTicket(myTicket.id, {
                status: 'cooking',
                applianceType: stationAppType || myTicket.applianceType,
                applianceRow: targetStation.row,
                applianceCol: targetStation.col,
                completesAt: tickNow + cookDurationMs,
              });
              moveStaffMember(chef.id, currentTile, 'Cooking');
              return;
            }
          }

          const carrySlots = [...(chef.carrySlots || [])];
          if (carrySlots.length > 0) {
            const counterSpots = listCounterServiceTiles(nextGrid, 'south');
            const counterSpot =
              counterSpots.find(
                (spot) =>
                  spot.counterRow === chef.counterTarget?.counterRow &&
                  spot.counterCol === chef.counterTarget?.counterCol
              ) || counterSpots[Math.floor(Math.random() * counterSpots.length)];
            if (!counterSpot) {
              moveStaffMember(chef.id, currentTile, 'Waiting for Counter');
              return;
            }
            if (
              chef.counterTarget?.counterRow !== counterSpot.counterRow ||
              chef.counterTarget?.counterCol !== counterSpot.counterCol
            ) {
              setStaffCounterTarget(chef.id, counterSpot);
            }
            const atCounter =
              currentTile.row === counterSpot.row && currentTile.col === counterSpot.col;
            if (!atCounter) {
              if (!canStaffMoveThisTick(chef)) {
                moveStaffMember(chef.id, currentTile, 'Delivering Food');
                return;
              }
              const step = findNextBfsStep(
                nextGrid,
                currentTile.row,
                currentTile.col,
                counterSpot.row,
                counterSpot.col
              );
              moveStaffMember(chef.id, { row: step.row, col: step.col }, 'Delivering Food');
              return;
            }
            for (const slot of carrySlots) {
              const recipe = prev.recipes.find((entry) => entry.id === slot.recipeId);
              if (recipe) {
                nextGrid = addCounterFood(
                  nextGrid,
                  counterSpot.counterRow,
                  counterSpot.counterCol,
                  recipe,
                  slot.quantity
                );
                addPopup(
                  counterSpot.counterRow,
                  counterSpot.counterCol,
                  `+${slot.quantity} ${recipe.name}`,
                  'emerald'
                );
              }
            }
            setStaffCarrySlots(chef.id, []);
            setStaffCounterTarget(chef.id, null);
            addStaffTips(chef.id, getStaffIncentiveAmount(chef), 'Stocking Counter');
            nextStats = {
              ...nextStats,
              dishesStocked: (nextStats.dishesStocked || 0) + carrySlots.length,
            };
            moveStaffMember(chef.id, currentTile, 'Stocking Counter');
            return;
          }

          const readyStations = listApplianceStations(
            nextGrid,
            currentTile.row,
            currentTile.col,
            (cell) => cell.applianceState.slots.some(slotIsReady)
          );
          const readyStation =
            readyStations.find((st) => !claimedReadyAppliances.has(`${st.row},${st.col}`)) ||
            readyStations[0];
          if (readyStation) {
            claimedReadyAppliances.add(`${readyStation.row},${readyStation.col}`);
            if (!chefIsOnStand(currentTile, readyStation.stand)) {
              if (!canStaffMoveThisTick(chef)) {
                moveStaffMember(chef.id, currentTile, 'Walking to Appliance');
                return;
              }
              const step = findNextBfsStep(
                nextGrid,
                currentTile.row,
                currentTile.col,
                readyStation.stand.row,
                readyStation.stand.col
              );
              moveStaffMember(chef.id, { row: step.row, col: step.col }, 'Walking to Appliance');
              return;
            }
            const cell = nextGrid[readyStation.row][readyStation.col];
            const linkedWs = APPLIANCE_WORKSTATION[cell.objectType] || null;
            if (linkedWs && getStationCleanliness(nextCleanliness, linkedWs) <= 0) {
              moveStaffMember(chef.id, currentTile, 'Station Grimy');
              return;
            }
            const slotIndex = cell.applianceState.slots.findIndex(slotIsReady);
            const slot = cell.applianceState.slots[slotIndex];
            const recipe = prev.recipes.find((entry) => entry.id === slot?.recipeId);
            if (recipe) {
              const slots = cell.applianceState.slots.map((item, index) =>
                index === slotIndex
                  ? { recipeId: null, startedAt: null, completesAt: null }
                  : item
              );
              nextGrid = nextGrid.map((gridRow, rowIndex) =>
                rowIndex === readyStation.row
                  ? gridRow.map((item, colIndex) =>
                      colIndex === readyStation.col
                        ? { ...item, applianceState: { ...item.applianceState, slots } }
                        : item
                    )
                  : gridRow
              );
              if (linkedWs) {
                nextCleanliness = adjustCleanliness(
                  nextCleanliness,
                  linkedWs,
                  -GRIME_PER_APPLIANCE_BATCH
                );
              }
              setStaffCarrySlots(chef.id, [{
                category: getFoodCategory(recipe),
                recipeId: recipe.id,
                quantity: recipe.batchYield || 1,
              }]);
              const counterSpots = listCounterServiceTiles(nextGrid, 'south');
              setStaffCounterTarget(
                chef.id,
                counterSpots[Math.floor(Math.random() * counterSpots.length)] || null
              );
              moveStaffMember(chef.id, currentTile, 'Collecting Food');
            }
            return;
          }

          if (!isCafeOpen) {
            moveStaffMember(chef.id, currentTile, 'Idle');
            return;
          }

          const cookingStations = listApplianceStations(
            nextGrid,
            currentTile.row,
            currentTile.col,
            (cell) => cell.applianceState.slots.some(slotIsCooking)
          );
          const allStations = listApplianceStations(nextGrid, currentTile.row, currentTile.col);
          const cookingStation =
            cookingStations.find((st) => !claimedHomeAppliances.has(`${st.row},${st.col}`)) ||
            cookingStations[0];
          const homeStation =
            cookingStation ||
            allStations.find((st) => !claimedHomeAppliances.has(`${st.row},${st.col}`)) ||
            allStations[0];
          if (!homeStation) return;
          claimedHomeAppliances.add(`${homeStation.row},${homeStation.col}`);
          if (chefIsOnStand(currentTile, homeStation.stand)) {
            const homeCell = nextGrid[homeStation.row]?.[homeStation.col];
            const homeWs = homeCell ? APPLIANCE_WORKSTATION[homeCell.objectType] : null;
            const homeBlocked = homeWs && getStationCleanliness(nextCleanliness, homeWs) <= 0;
            moveStaffMember(
              chef.id,
              currentTile,
              homeBlocked ? 'Station Grimy' : cookingStation ? 'Cooking' : 'Prepping'
            );
            return;
          }
          if (!canStaffMoveThisTick(chef)) {
            moveStaffMember(chef.id, currentTile, 'Walking to Appliance');
            return;
          }
          const step = findNextBfsStep(
            nextGrid,
            currentTile.row,
            currentTile.col,
            homeStation.stand.row,
            homeStation.stand.col
          );
          moveStaffMember(chef.id, { row: step.row, col: step.col }, 'Walking to Appliance');
        });

        // 5c) Waiters (including Bonus Shift) carry distinct recipe slots from counters
        // to seated guests, delivering onto ANY accessible side of a connected table group.
        if (activeWaiters.length > 0) {
          const claimedGuestIds = new Set();

          activeWaiters.forEach((waiter, waiterIdx) => {
            let waiterLiveTile = waiter.tile || { row: 3, col: 4 };
            let waiterCarrySlots = (waiter.carrySlots || []).map((slot) =>
              normalizeFoodSlot(slot, prev.recipes)
            );
            const { slots: carryLimit, perSlot: perSlotLimit } = getWaiterCarryLimits(waiter);
            const canTakeFromSlot = (slot) => {
              if (slot.quantity <= 0) return false;
              const carried = waiterCarrySlots.find(
                (item) => item.category === slot.category && item.recipeId === slot.recipeId
              );
              return carried ? carried.quantity < perSlotLimit : waiterCarrySlots.length < carryLimit;
            };

            // 5c-Ticket Pipeline:
            //   1) Continue active 'serving' ticket -> walk to customer table -> serve
            //   2) Continue active 'passing_order' ticket -> walk to counter -> log for chef
            //   3) Continue active 'taking_order' ticket -> walk to table -> collect order
            //   4) Claim an unclaimed 'order_ready' ticket -> walk to counter -> pick up dish
            //   5) Claim an unclaimed 'waiting_to_order' ticket -> walk to table
            const myServingTicket = nextOrderTickets.find(
              (t) => t.claimedByWaiterId === waiter.id && t.status === 'serving'
            );
            const myPassingTicket = nextOrderTickets.find(
              (t) => t.claimedByWaiterId === waiter.id && t.status === 'passing_order'
            );
            const myTakingTicket = nextOrderTickets.find(
              (t) => t.claimedByWaiterId === waiter.id && t.status === 'taking_order'
            );
            const myPickupTicket = nextOrderTickets.find(
              (t) => t.claimedByWaiterId === waiter.id && t.status === 'order_ready'
            );

            const pathToCustomerTable = (guest) => {
              const seatCell = nextGrid[guest.seatRow]?.[guest.seatCol];
              const directTableTile =
                getAdjacentTile(guest.seatRow, guest.seatCol, seatCell?.facing) ||
                { row: guest.seatRow, col: guest.seatCol };
              const connectedDelivery = getConnectedTableDeliverySpots(
                nextGrid,
                directTableTile.row,
                directTableTile.col
              );
              const bfs = findNextBfsStepToAnyTarget(
                nextGrid,
                waiterLiveTile.row,
                waiterLiveTile.col,
                connectedDelivery.spots
              );
              return { directTableTile, bfs };
            };

            // 1) Deliver ready dish to customer table
            if (myServingTicket) {
              const guest = nextCustomers.find((c) => c.id === myServingTicket.customerId);
              const recipe = prev.recipes.find((r) => r.id === myServingTicket.recipeId);
              if (!guest || !recipe) {
                removeTicket(myServingTicket.id);
              } else {
                const { directTableTile, bfs } = pathToCustomerTable(guest);
                if (bfs.reachable) {
                  let arrived = bfs.distance === 0;
                  if (!arrived && canStaffMoveThisTick(waiter)) {
                    waiterLiveTile = { row: bfs.row, col: bfs.col };
                    arrived = bfs.arrived;
                  }
                  moveStaffMember(waiter.id, waiterLiveTile, arrived ? 'Serving' : 'Walking to Table');
                  if (arrived) {
                    const unitPrice = recipe.unitPrice || 1;
                    const purchase = {
                      items: [{ recipeId: recipe.id, quantity: 1, unitPrice }],
                      unitsBought: 1,
                      isCombo: false,
                      comboBonusGold: 0,
                      totalGold: unitPrice,
                      startedAt: tickNow,
                    };
                    const eatMs = 3600 + Math.floor(Math.random() * 2800);
                    nextCustomers = nextCustomers.map((c) =>
                      c.id === guest.id
                        ? {
                            ...c,
                            state: 'eating',
                            eatingAt: tickNow,
                            eatingDurationMs: eatMs,
                            purchase,
                            thought: `Enjoying ${recipe.name}!`,
                          }
                        : c
                    );
                    removeTicket(myServingTicket.id);
                    // Remove 1 served dish from waiter tray
                    let removed = false;
                    waiterCarrySlots = waiterCarrySlots
                      .map((slot) => {
                        if (!removed && slot.recipeId === recipe.id && slot.quantity > 0) {
                          removed = true;
                          return { ...slot, quantity: slot.quantity - 1 };
                        }
                        return slot;
                      })
                      .filter((slot) => slot.quantity > 0);
                    setStaffCarrySlots(waiter.id, waiterCarrySlots);
                    nextStats = {
                      ...nextStats,
                      dishesServed: (nextStats.dishesServed || 0) + 1,
                      unitsSold: (nextStats.unitsSold || 0) + 1,
                    };
                    addStaffTips(waiter.id, getStaffIncentiveAmount(waiter), 'Serving');
                    addPopup(
                      bfs.spot?.tableRow ?? directTableTile.row,
                      bfs.spot?.tableCol ?? directTableTile.col,
                      `Served ${recipe.name}!`,
                      'amber'
                    );
                  }
                  setStaffCarrySlots(waiter.id, waiterCarrySlots);
                  return;
                }
              }
            }

            // 2) Walk to Counter pass to log collected order ticket for Chef
            if (myPassingTicket) {
              const recipe = prev.recipes.find((r) => r.id === myPassingTicket.recipeId);
              const counterSpot = findNearestCounterNorthTile(
                nextGrid,
                waiterLiveTile.row,
                waiterLiveTile.col
              );
              if (counterSpot) {
                const alreadyAtCounter =
                  waiterLiveTile.row === counterSpot.row && waiterLiveTile.col === counterSpot.col;
                let atCounter = alreadyAtCounter;
                if (!alreadyAtCounter && canStaffMoveThisTick(waiter)) {
                  const step = findNextBfsStep(
                    nextGrid,
                    waiterLiveTile.row,
                    waiterLiveTile.col,
                    counterSpot.row,
                    counterSpot.col
                  );
                  waiterLiveTile = { row: step.row, col: step.col };
                  atCounter =
                    step.arrived ||
                    (waiterLiveTile.row === counterSpot.row &&
                      waiterLiveTile.col === counterSpot.col);
                }
                if (atCounter) {
                  updateTicket(myPassingTicket.id, {
                    status: 'queued_for_chef',
                    claimedByWaiterId: null,
                    counterRow: counterSpot.counterRow,
                    counterCol: counterSpot.counterCol,
                  });
                  moveStaffMember(waiter.id, waiterLiveTile, 'Passing Order');
                  if (recipe) {
                    addPopup(
                      counterSpot.counterRow,
                      counterSpot.counterCol,
                      `Ticket: ${recipe.name}`,
                      'amber'
                    );
                  }
                } else {
                  moveStaffMember(waiter.id, waiterLiveTile, 'Passing Order');
                }
                setStaffCarrySlots(waiter.id, waiterCarrySlots);
                return;
              }
            }

            // 3) Walk to Customer Table to collect order
            if (myTakingTicket) {
              const guest = nextCustomers.find((c) => c.id === myTakingTicket.customerId);
              const recipe = prev.recipes.find((r) => r.id === myTakingTicket.recipeId);
              if (!guest || !recipe) {
                removeTicket(myTakingTicket.id);
              } else {
                const { bfs } = pathToCustomerTable(guest);
                if (bfs.reachable) {
                  let arrived = bfs.distance === 0;
                  if (!arrived && canStaffMoveThisTick(waiter)) {
                    waiterLiveTile = { row: bfs.row, col: bfs.col };
                    arrived = bfs.arrived;
                  }
                  if (arrived) {
                    updateTicket(myTakingTicket.id, { status: 'passing_order' });
                    nextCustomers = nextCustomers.map((c) =>
                      c.id === guest.id
                        ? { ...c, state: 'awaiting_food', thought: `Ordered ${recipe.name}…` }
                        : c
                    );
                    moveStaffMember(waiter.id, waiterLiveTile, 'Taking Order');
                  } else {
                    moveStaffMember(waiter.id, waiterLiveTile, 'Walking to Table');
                  }
                  setStaffCarrySlots(waiter.id, waiterCarrySlots);
                  return;
                }
              }
            }

            // 4) Pick up an order_ready dish from Counter (claimed or newly claimed)
            let readyTicket = myPickupTicket;
            if (!readyTicket) {
              readyTicket = nextOrderTickets.find(
                (t) => t.status === 'order_ready' && !t.claimedByWaiterId
              );
              if (readyTicket) {
                updateTicket(readyTicket.id, { claimedByWaiterId: waiter.id });
                readyTicket = { ...readyTicket, claimedByWaiterId: waiter.id };
              }
            }
            if (readyTicket) {
              const recipe = prev.recipes.find((r) => r.id === readyTicket.recipeId);
              const pickupSpot =
                (readyTicket.counterRow != null &&
                  getCounterServiceTile(
                    nextGrid,
                    readyTicket.counterRow,
                    readyTicket.counterCol,
                    'north'
                  )) ||
                findNearestCounterNorthTile(nextGrid, waiterLiveTile.row, waiterLiveTile.col);
              if (pickupSpot && recipe) {
                const alreadyAtCounter =
                  waiterLiveTile.row === pickupSpot.row && waiterLiveTile.col === pickupSpot.col;
                let atCounter = alreadyAtCounter;
                if (!alreadyAtCounter && canStaffMoveThisTick(waiter)) {
                  const step = findNextBfsStep(
                    nextGrid,
                    waiterLiveTile.row,
                    waiterLiveTile.col,
                    pickupSpot.row,
                    pickupSpot.col
                  );
                  waiterLiveTile = { row: step.row, col: step.col };
                  atCounter =
                    step.arrived ||
                    (waiterLiveTile.row === pickupSpot.row &&
                      waiterLiveTile.col === pickupSpot.col);
                }
                if (atCounter) {
                  const takenRes = takeOneFromCounterFood(
                    nextGrid,
                    pickupSpot.counterRow,
                    pickupSpot.counterCol,
                    recipe.id
                  );
                  nextGrid = takenRes.grid;
                  const cat = getFoodCategory(recipe);
                  const existingSlot = waiterCarrySlots.find(
                    (s) => s.category === cat && s.recipeId === recipe.id
                  );
                  if (existingSlot) {
                    existingSlot.quantity += 1;
                  } else {
                    waiterCarrySlots.push({ category: cat, recipeId: recipe.id, quantity: 1 });
                  }
                  waiterCarrySlots = sortFoodSlots(waiterCarrySlots);
                  updateTicket(readyTicket.id, { status: 'serving' });
                  setStaffCarrySlots(waiter.id, waiterCarrySlots);
                  moveStaffMember(waiter.id, waiterLiveTile, 'Picking Up Dish');
                } else {
                  moveStaffMember(waiter.id, waiterLiveTile, 'Walking to Counter');
                }
                setStaffCarrySlots(waiter.id, waiterCarrySlots);
                return;
              }
            }

            // 5) Claim nearest unclaimed waiting_to_order ticket
            const waitingTickets = nextOrderTickets
              .filter((t) => t.status === 'waiting_to_order' && !t.claimedByWaiterId)
              .sort(
                (a, b) =>
                  manhattanDist(waiterLiveTile.row, waiterLiveTile.col, a.seatRow, a.seatCol) -
                  manhattanDist(waiterLiveTile.row, waiterLiveTile.col, b.seatRow, b.seatCol)
              );
            if (waitingTickets.length > 0) {
              const claimed = waitingTickets[0];
              updateTicket(claimed.id, {
                claimedByWaiterId: waiter.id,
                status: 'taking_order',
              });
              const guest = nextCustomers.find((c) => c.id === claimed.customerId);
              if (guest) {
                const { bfs } = pathToCustomerTable(guest);
                if (bfs.reachable && bfs.distance > 0 && canStaffMoveThisTick(waiter)) {
                  waiterLiveTile = { row: bfs.row, col: bfs.col };
                }
              }
              moveStaffMember(waiter.id, waiterLiveTile, 'Walking to Table');
              setStaffCarrySlots(waiter.id, waiterCarrySlots);
              return;
            }

            const seatedGuests = nextCustomers.filter(
              (customer) => customer.state === 'seated' && !claimedGuestIds.has(customer.id)
            );

            // Evaluate reachable delivery routes across connected tables for every unclaimed seated guest
            let chosenDelivery = null;
            if (waiterCarrySlots.length > 0 && seatedGuests.length > 0) {
              for (const guest of seatedGuests) {
                const seatCell = nextGrid[guest.seatRow]?.[guest.seatCol];
                const directTableTile =
                  getAdjacentTile(guest.seatRow, guest.seatCol, seatCell?.facing) ||
                  { row: guest.seatRow, col: guest.seatCol };
                const connectedDelivery = getConnectedTableDeliverySpots(
                  nextGrid,
                  directTableTile.row,
                  directTableTile.col
                );
                const bfs = findNextBfsStepToAnyTarget(
                  nextGrid,
                  waiterLiveTile.row,
                  waiterLiveTile.col,
                  connectedDelivery.spots
                );
                if (!bfs.reachable) continue;
                if (!chosenDelivery || bfs.distance < chosenDelivery.bfs.distance) {
                  chosenDelivery = {
                    guest,
                    directTableTile,
                    bfs,
                  };
                }
              }
            }

            if (chosenDelivery) {
              claimedGuestIds.add(chosenDelivery.guest.id);
              const alreadyAtConnectedTable = chosenDelivery.bfs.distance === 0;
              let waiterAdjacent = alreadyAtConnectedTable;

              if (!alreadyAtConnectedTable) {
                if (canStaffMoveThisTick(waiter)) {
                  waiterLiveTile = { row: chosenDelivery.bfs.row, col: chosenDelivery.bfs.col };
                  waiterAdjacent = chosenDelivery.bfs.arrived;
                }
              }

              moveStaffMember(waiter.id, waiterLiveTile, waiterAdjacent ? 'Serving' : 'Walking to Table');

              if (waiterAdjacent) {
                const carriedStock = Object.fromEntries(
                  waiterCarrySlots.map((slot) => [slot.recipeId, slot.quantity])
                );
                const purchaseResult = processCustomerPurchaseInState(
                  {
                    ...prev,
                    grid: nextGrid,
                    cafeStock: carriedStock,
                    customers: nextCustomers,
                  },
                  chosenDelivery.guest.id,
                  tickNow
                );
                nextCustomers = purchaseResult.state.customers;
                if (purchaseResult.purchase) {
                  waiterCarrySlots = sortFoodSlots(
                    Object.entries(purchaseResult.state.cafeStock || {})
                      .filter(([, quantity]) => quantity > 0)
                      .map(([recipeId, quantity]) => {
                        const recipe = prev.recipes.find((entry) => entry.id === recipeId);
                        return { category: getFoodCategory(recipe), recipeId, quantity };
                      })
                  );
                  setStaffCarrySlots(waiter.id, waiterCarrySlots);
                  const purchasedItem = purchaseResult.purchase.items[0];
                  const recipe = prev.recipes.find((item) => item.id === purchasedItem.recipeId);
                  nextStats = {
                    ...nextStats,
                    dishesServed: (nextStats.dishesServed || 0) + purchaseResult.purchase.unitsBought,
                    unitsSold: (nextStats.unitsSold || 0) + purchaseResult.purchase.unitsBought,
                  };
                  addStaffTips(
                    waiter.id,
                    getStaffIncentiveAmount(waiter, { isCombo: purchaseResult.purchase.isCombo }),
                    'Serving'
                  );
                  const popupRow = chosenDelivery.bfs.spot?.tableRow ?? chosenDelivery.directTableTile.row;
                  const popupCol = chosenDelivery.bfs.spot?.tableCol ?? chosenDelivery.directTableTile.col;
                  addPopup(
                    popupRow,
                    popupCol,
                    `Delivered ${purchaseResult.purchase.unitsBought} ${recipe?.name || 'treat'}!`,
                    'amber'
                  );
                }
              }
            } else {
              const loadableCounter = findNearestCounterNorthTile(
                nextGrid,
                waiterLiveTile.row,
                waiterLiveTile.col,
                (counter) =>
                  (counter.counterState?.foodSlots || []).some(canTakeFromSlot)
              );
              if (loadableCounter) {
                const alreadyAtCounter =
                  waiterLiveTile.row === loadableCounter.row &&
                  waiterLiveTile.col === loadableCounter.col;
                let atCounter = alreadyAtCounter;
                if (!alreadyAtCounter && canStaffMoveThisTick(waiter)) {
                  const step = findNextBfsStep(
                    nextGrid,
                    waiterLiveTile.row,
                    waiterLiveTile.col,
                    loadableCounter.row,
                    loadableCounter.col
                  );
                  waiterLiveTile = { row: step.row, col: step.col };
                  atCounter =
                    step.arrived ||
                    (waiterLiveTile.row === loadableCounter.row &&
                      waiterLiveTile.col === loadableCounter.col);
                }
                if (atCounter) {
                  const foodSlots = (
                    nextGrid[loadableCounter.counterRow][loadableCounter.counterCol].counterState?.foodSlots || []
                  ).map((slot) => normalizeFoodSlot(slot, prev.recipes));
                  const remainingSlots = [];
                  for (const slot of foodSlots) {
                    if (!canTakeFromSlot(slot)) {
                      if (slot.quantity > 0) remainingSlots.push(slot);
                      continue;
                    }
                    // One recipe per tray slot: never mix types (or categories) in a slot.
                    let carried = waiterCarrySlots.find(
                      (item) => item.category === slot.category && item.recipeId === slot.recipeId
                    );
                    if (!carried) {
                      carried = { category: slot.category, recipeId: slot.recipeId, quantity: 0 };
                      waiterCarrySlots.push(carried);
                    }
                    const taken = Math.min(slot.quantity, perSlotLimit - carried.quantity);
                    carried.quantity += taken;
                    if (slot.quantity - taken > 0) {
                      remainingSlots.push({ ...slot, quantity: slot.quantity - taken });
                    }
                  }
                  waiterCarrySlots = sortFoodSlots(waiterCarrySlots);
                  nextGrid = setCounterFoodSlots(
                    nextGrid,
                    loadableCounter.counterRow,
                    loadableCounter.counterCol,
                    remainingSlots
                  );
                  setStaffCarrySlots(waiter.id, waiterCarrySlots);
                  moveStaffMember(waiter.id, waiterLiveTile, 'Collecting Food');
                } else {
                  moveStaffMember(waiter.id, waiterLiveTile, 'Walking to Counter');
                }
              } else if (!isCafeOpen) {
                moveStaffMember(waiter.id, waiterLiveTile, 'Idle');
              } else if (walkCadence && canStaffMoveThisTick(waiter)) {
                const patrolTarget = pickPatrolWaypoint(nextGrid, waiterIdx + 1, tickNow, 11);
                if (patrolTarget) {
                  const step = findNextBfsStep(
                    nextGrid,
                    waiterLiveTile.row,
                    waiterLiveTile.col,
                    patrolTarget.row,
                    patrolTarget.col
                  );
                  waiterLiveTile = { row: step.row, col: step.col };
                  moveStaffMember(waiter.id, waiterLiveTile, 'Working');
                }
              }
            }
            setStaffCarrySlots(waiter.id, waiterCarrySlots);
          });
        }

        // 5d) Cashiers (including Bonus Shift): Must be standing IN their assigned
        // counter station tile BEFORE entering the Processing state, then process
        // the transaction over several ticks rather than claiming payment instantly.
        let nextChefsWhim = getDailyChefsWhim(prev.recipes, prev.chefsWhim);
        if (counterCount > 0 && activeCashiers.length > 0) {
          const northSpots = listCounterServiceTiles(nextGrid, 'north');
          const claimedPayingGuestIds = new Set();
          const claimedStationKeys = new Set();

          // Reserve guests & stations already mid-processing by another cashier
          activeCashiers.forEach((cashier) => {
            const job = cashier.checkoutJob;
            if (!job?.customerId) return;
            const tile = cashier.tile || { row: 2, col: 4 };
            const station = getCounterSouthTile(nextGrid, job.counterRow, job.counterCol);
            const guest = nextCustomers.find((c) => c.id === job.customerId && c.state === 'paying');
            const guestSpot = guest
              ? northSpots.find(
                  (s) =>
                    s.row === guest.row &&
                    s.col === guest.col &&
                    s.counterRow === job.counterRow &&
                    s.counterCol === job.counterCol
                )
              : null;
            if (
              station &&
              guest &&
              guestSpot &&
              tile.row === station.row &&
              tile.col === station.col
            ) {
              claimedPayingGuestIds.add(guest.id);
              claimedStationKeys.add(`${station.row},${station.col}`);
            }
          });

          const guestCounterTiles = new Set(
            nextCustomers
              .filter((c) => c.state === 'paying' || c.state === 'queuing_counter')
              .map((c) => (c.state === 'paying' ? `${c.row},${c.col}` : `${c.targetRow},${c.targetCol}`))
          );

          activeCashiers.forEach((cashier) => {
            const currCashierTile = cashier.tile || { row: 2, col: 4 };
            const activeJob = cashier.checkoutJob;

            // 1) Continue active processing transaction while stationed at assigned counter
            if (activeJob?.customerId) {
              const station = getCounterSouthTile(nextGrid, activeJob.counterRow, activeJob.counterCol);
              const jobGuest = nextCustomers.find(
                (c) => c.id === activeJob.customerId && c.state === 'paying'
              );
              const jobGuestSpot = jobGuest
                ? northSpots.find(
                    (s) =>
                      s.row === jobGuest.row &&
                      s.col === jobGuest.col &&
                      s.counterRow === activeJob.counterRow &&
                      s.counterCol === activeJob.counterCol
                  )
                : null;
              const stillAtStation = Boolean(
                station &&
                  currCashierTile.row === station.row &&
                  currCashierTile.col === station.col
              );

              if (stillAtStation && jobGuest && jobGuestSpot) {
                const totalTicks =
                  activeJob.totalTicks ||
                  (cashier.overworked ? CASHIER_PROCESS_TICKS + 1 : CASHIER_PROCESS_TICKS);
                const nextTicks = (activeJob.ticks || 0) + 1;
                if (nextTicks < totalTicks) {
                  setStaffCheckoutJob(
                    cashier.id,
                    { ...activeJob, ticks: nextTicks, totalTicks },
                    'Processing',
                    currCashierTile
                  );
                  return;
                }

                // Transaction finished processing — claim payment now!
                playSfx('collection', prev.settings);
                const purchase = getCustomerPurchaseDetails(
                  jobGuest,
                  prev.recipes,
                  prev.firstDiscoveries
                );
                const varietyRep = getMenuVarietyRep(purchase, nextCafeSales);
                nextCafeSales = varietyRep.recentCafeSales;
                const cashierStats = getStaffEffectiveStats(cashier);
                const earnedGold = Math.round(
                  purchase.gold * (1 + (petGoldPct + cashierStats.goldBonusPct) / 100)
                );
                const whimTrack = trackChefsWhimSale(
                  nextChefsWhim,
                  purchase.items,
                  prev.recipes
                );
                nextChefsWhim = whimTrack.chefsWhim;
                const harmonyMult = 1 + (spatial.themeHarmony.repBonusPct || 0) / 100;
                const earnedRep =
                  Math.round(purchase.rep * varietyRep.multiplier * petRepMult * harmonyMult) +
                  whimTrack.trioBonusRep +
                  ecoStatus.farmFreshRepBonus;
                const earnedXp = Math.round(purchase.xp * (1 + petXpPct / 100));

                nextPlayer = applyProgression(nextPlayer, earnedGold, earnedXp, earnedRep);
                nextCustomers = prev.exitPos
                  ? nextCustomers.map((c) =>
                      c.id === jobGuest.id
                        ? { ...c, state: 'leaving', leavingAt: tickNow, thought: 'Bye-bye!' }
                        : c
                    )
                  : nextCustomers.filter((c) => c.id !== jobGuest.id);
                setStaffCheckoutJob(cashier.id, null, 'Checking Out', currCashierTile);
                addStaffTips(
                  cashier.id,
                  getStaffIncentiveAmount(cashier, { isCombo: purchase.isCombo }),
                  'Checking Out'
                );
                addPopup(
                  station.counterRow,
                  station.counterCol,
                  purchase.isCombo
                    ? `+${earnedGold}G (+20% Combo Tip!)`
                    : `+${earnedGold}G · ${purchase.units} treats`,
                  'emerald'
                );
                // The popup above is only visible in Café mode; log every staff
                // sale and toast it when the player is elsewhere so background
                // gold/XP/rep gains are never unexplained.
                const saleText = `+${earnedGold}G — ${purchase.units} treat${purchase.units === 1 ? '' : 's'} sold to ${jobGuest.name} (+${earnedXp} XP, +${earnedRep} Rep)`;
                nextActivityLog = appendActivityLog(nextActivityLog, saleText, tickNow);
                if (prev.activeMode !== 'Cafe') pushToast(saleText, 'emerald');
                if (whimTrack.trioBonusRep > 0) {
                  addPopup(
                    station.counterRow,
                    station.counterCol,
                    "Chef's Whim Trio! +25 Rep",
                    'violet'
                  );
                }
                return;
              }

              // Stale checkout job (guest manually checked out or counter moved)
              setStaffCheckoutJob(cashier.id, null, 'Ready', currCashierTile);
            }

            // 2) Find an unclaimed paying guest whose counter has an unclaimed south station
            let targetAssignment = null;
            for (const guest of nextCustomers) {
              if (guest.state !== 'paying' || claimedPayingGuestIds.has(guest.id)) continue;
              const guestSpot = northSpots.find(
                (spot) => spot.row === guest.row && spot.col === guest.col
              );
              if (!guestSpot) continue;
              const station = getCounterSouthTile(nextGrid, guestSpot.counterRow, guestSpot.counterCol);
              if (!station) continue;
              const stationKey = `${station.row},${station.col}`;
              if (claimedStationKeys.has(stationKey)) continue;
              const dist = manhattanDist(
                currCashierTile.row,
                currCashierTile.col,
                station.row,
                station.col
              );
              if (!targetAssignment || dist < targetAssignment.dist) {
                targetAssignment = { guest, station, stationKey, dist };
              }
            }

            if (targetAssignment) {
              claimedPayingGuestIds.add(targetAssignment.guest.id);
              claimedStationKeys.add(targetAssignment.stationKey);
              const { guest, station } = targetAssignment;
              const alreadyAtStation =
                currCashierTile.row === station.row && currCashierTile.col === station.col;

              if (alreadyAtStation) {
                // Must be in the assigned station BEFORE entering Processing state
                const totalTicks = cashier.overworked
                  ? CASHIER_PROCESS_TICKS + 1
                  : CASHIER_PROCESS_TICKS;
                setStaffCheckoutJob(
                  cashier.id,
                  {
                    customerId: guest.id,
                    counterRow: station.counterRow,
                    counterCol: station.counterCol,
                    ticks: 1,
                    totalTicks,
                  },
                  'Processing',
                  currCashierTile
                );
                return;
              }

              if (!canStaffMoveThisTick(cashier)) {
                setStaffCheckoutJob(cashier.id, null, 'Walking to Station', currCashierTile);
                return;
              }

              const step = findNextBfsStep(
                nextGrid,
                currCashierTile.row,
                currCashierTile.col,
                station.row,
                station.col
              );
              const nextTile = { row: step.row, col: step.col };
              const arrivedAtStation = nextTile.row === station.row && nextTile.col === station.col;
              // Arriving at station sets 'At Station'; Processing begins on the next tick while stationed.
              setStaffCheckoutJob(
                cashier.id,
                null,
                arrivedAtStation ? 'At Station' : 'Walking to Station',
                nextTile
              );
              return;
            }

            // 3) No paying guest waiting: stand by at an unclaimed counter south station
            const idleStation =
              findNearestCounterSouthTile(
                nextGrid,
                currCashierTile.row,
                currCashierTile.col,
                (_counter, r, c) => {
                  const stand = getCounterSouthTile(nextGrid, r, c);
                  if (!stand) return false;
                  const sKey = `${stand.row},${stand.col}`;
                  return !claimedStationKeys.has(sKey) && !guestCounterTiles.has(sKey);
                }
              ) ||
              findNearestCounterSouthTile(
                nextGrid,
                currCashierTile.row,
                currCashierTile.col,
                (_counter, r, c) => {
                  const stand = getCounterSouthTile(nextGrid, r, c);
                  return stand ? !claimedStationKeys.has(`${stand.row},${stand.col}`) : false;
                }
              );

            if (!idleStation) {
              setStaffCheckoutJob(cashier.id, null, isCafeOpen ? 'Ready' : 'Idle', currCashierTile);
              return;
            }

            claimedStationKeys.add(`${idleStation.row},${idleStation.col}`);
            const atIdleStation =
              currCashierTile.row === idleStation.row && currCashierTile.col === idleStation.col;
            if (atIdleStation) {
              setStaffCheckoutJob(cashier.id, null, isCafeOpen ? 'Ready' : 'Idle', currCashierTile);
              return;
            }

            if (!canStaffMoveThisTick(cashier)) {
              setStaffCheckoutJob(cashier.id, null, 'Walking to Station', currCashierTile);
              return;
            }

            const step = findNextBfsStep(
              nextGrid,
              currCashierTile.row,
              currCashierTile.col,
              idleStation.row,
              idleStation.col
            );
            const nextTile = { row: step.row, col: step.col };
            const reached = nextTile.row === idleStation.row && nextTile.col === idleStation.col;
            setStaffCheckoutJob(
              cashier.id,
              null,
              reached ? (isCafeOpen ? 'Ready' : 'Idle') : 'Walking to Station',
              nextTile
            );
          });
        }

        return {
          ...prev,
          player: nextPlayer,
          grid: nextGrid,
          recentCafeSales: nextCafeSales,
          activityLog: nextActivityLog,
          inventory: nextInventory,
          sparkles: nextSparkles,
          stats: nextStats,
          cafeStock: nextCafeStock,
          gardenTiles: nextGardenTiles,
          chefsWhim: nextChefsWhim,
          staffRoster: nextRoster,
          customers: nextCustomers,
          orderTickets: nextOrderTickets,
          customerSpawnSeq: nextCustomerSpawnSeq,
          floatingPopups: nextPopups,
          market: nextMarket,
          workstationCleanliness: nextCleanliness,
        };
      });
    }, 1500);

    return () => clearInterval(simInterval);
  }, [pushToast]);

  const seating = useMemo(() => evaluateCafeSeating(state.grid), [state.grid]);

  const bonuses = useMemo(() => {
    const equippedPet = state.pets.find((p) => p.id === state.equippedPetId) || null;
    const activeCashiers = getActiveStaffForRole(state.staffRoster || [], state.staffSlots || {}, 'Cashier');
    const activeMaids = getActiveStaffForRole(state.staffRoster || [], state.staffSlots || {}, 'Maid');
    const activeWaiters = getActiveStaffForRole(state.staffRoster || [], state.staffSlots || {}, 'Waiter');
    const activeChefs = getActiveStaffForRole(state.staffRoster || [], state.staffSlots || {}, 'Chef');

    const cashierGoldBonus = activeCashiers.reduce(
      (sum, c) => sum + getStaffEffectiveStats(c).goldBonusPct,
      0
    );
    const goldBonusPct =
      (equippedPet?.bonusType === 'gold' ? equippedPet.bonusPct : 0) + cashierGoldBonus;

    const repBonusPct = equippedPet?.bonusType === 'rep' ? equippedPet.bonusPct : 0;
    const xpBonusPct = equippedPet?.bonusType === 'xp' ? equippedPet.bonusPct : 0;
    const speedBonusPct = Math.min(
      50,
      activeCashiers.reduce((sum, c) => sum + getStaffEffectiveStats(c).speedBonusPct, 0)
    );
    const cookSpeedBonusPct = Math.min(
      30,
      +activeChefs.reduce((sum, c) => sum + getStaffEffectiveStats(c).cookBonusPct, 0).toFixed(1)
    );
    const maidRepPerSparkle = activeMaids.reduce(
      (best, m) => Math.max(best, getStaffEffectiveStats(m).cleanRep),
      0
    );
    const overworkedCount = [...activeCashiers, ...activeMaids, ...activeWaiters, ...activeChefs]
      .filter((m) => m.overworked).length;

    return {
      equippedPet,
      goldBonusPct,
      repBonusPct,
      xpBonusPct,
      speedBonusPct,
      cookSpeedBonusPct,
      overworkedCount,
      hasActiveMaid: activeMaids.length > 0,
      hasActiveCashier: activeCashiers.length > 0,
      hasActiveWaiter: activeWaiters.length > 0,
      hasActiveChef: activeChefs.length > 0,
      maidRepPerSparkle,
      satchelCount: countSatchelItems(state.inventory),
    };
  }, [state.pets, state.equippedPetId, state.staffRoster, state.staffSlots, state.inventory]);

  // --- Core PHP-PDO-mappable Action Functions ---

  const placeTileObject = useCallback(
    (row, col, objectType, facing = 'S', customization = {}) => {
      if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return;
      const catalogItem = PLACEABLE_CATALOG[objectType];
      if (!catalogItem) return;

      const existing = state.grid[row][col];
      if (existing.objectType !== null) {
        playSfx('error', state.settings);
        pushToast('That tile already has an item! Remove it first or pick an empty tile.', 'rose');
        return;
      }
      if (state.player.gold < catalogItem.cost) {
        playSfx('error', state.settings);
        pushToast(`Need ${catalogItem.cost} Gold to place ${catalogItem.name}.`, 'rose');
        return;
      }

      const nextGrid = state.grid.map((r, rIdx) =>
        rIdx === row
          ? r.map((cell, cIdx) =>
              cIdx === col
                ? {
                    ...cell,
                    objectType,
                    facing,
                    theme_id: customization.theme_id || null,
                    variant_id: customization.variant_id || null,
                    applianceState: APPLIANCE_TYPES.includes(objectType)
                      ? createApplianceState(1)
                      : null,
                    counterState: objectType === 'counter' ? { foodSlots: [] } : null,
                  }
                : cell
            )
          : r
      );

      playSfx('pop', state.settings);
      setLastPlacedKey(`${row},${col}`);
      pushToast(`Placed ${catalogItem.name} (-${catalogItem.cost} Gold)`, 'emerald');
      setState({
        ...state,
        player: {
          ...state.player,
          gold: state.player.gold - catalogItem.cost,
        },
        grid: nextGrid,
      });
    },
    [pushToast, state]
  );

  const removeTileObject = useCallback(
    (row, col) => {
      if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return;
      setState((prev) => {
        const cell = prev.grid[row][col];
        if (!cell.objectType) return prev;
        const catalogItem = PLACEABLE_CATALOG[cell.objectType];

        const stashedEntry = {
          stashId: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          objectType: cell.objectType,
          facing: cell.facing,
          theme_id: cell.theme_id || null,
          variant_id: cell.variant_id || null,
          applianceState: cell.applianceState ? structuredClone(cell.applianceState) : null,
          counterState: cell.counterState ? structuredClone(cell.counterState) : null,
        };

        const nextGrid = prev.grid.map((r, rIdx) =>
          rIdx === row
            ? r.map((c, cIdx) =>
                cIdx === col
                  ? {
                      ...c,
                      objectType: null,
                      facing: 'S',
                      theme_id: null,
                      variant_id: null,
                      applianceState: null,
                      counterState: null,
                    }
                  : c
              )
            : r
        );

        let nextInventory = prev.inventory;
        const containerDef = STORAGE_CONTAINERS[cell.objectType];
        if (containerDef) {
          const nextCaps = getStorageCapacity(nextGrid);
          const bucketKey = containerDef.storageKey;
          const maxForBucket = nextCaps[bucketKey];
          let keptCount = 0;
          const nowTs = Date.now();
          nextInventory = {
            ...prev.inventory,
            ingredients: (prev.inventory.ingredients || []).map((ing) => {
              if (ing.storage !== bucketKey || (ing.qty || 0) <= 0) return ing;
              if (keptCount + ing.qty <= maxForBucket) {
                keptCount += ing.qty;
                return ing;
              }
              return {
                ...ing,
                storage: 'satchel',
                expiresAt: ing.requiresCold ? ing.expiresAt || nowTs + SPOIL_DURATION_MS : null,
              };
            }),
          };
        }

        playSfx('pop', prev.settings);
        const lvLabel = stashedEntry.applianceState ? ` (Lv.${stashedEntry.applianceState.level})` : '';
        pushToast(`Moved ${catalogItem?.name || 'item'}${lvLabel} to Stash!`, 'amber');

        return {
          ...prev,
          grid: nextGrid,
          inventory: nextInventory,
          stash: [stashedEntry, ...(prev.stash || [])],
        };
      });
    },
    [pushToast]
  );

  const placeStashedItem = useCallback(
    (row, col, stashId, facing = 'S') => {
      if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return;
      setState((prev) => {
        const existing = prev.grid[row][col];
        if (existing.objectType !== null) {
          playSfx('error', prev.settings);
          pushToast('That tile already has an item!', 'rose');
          return prev;
        }
        const entry = (prev.stash || []).find((item) => item.stashId === stashId);
        if (!entry) return prev;

        const catalogItem = PLACEABLE_CATALOG[entry.objectType];
        const nextGrid = prev.grid.map((r, rIdx) =>
          rIdx === row
            ? r.map((c, cIdx) =>
                cIdx === col
                  ? {
                      ...c,
                      objectType: entry.objectType,
                      facing: facing || entry.facing || 'S',
                      theme_id: entry.theme_id || null,
                      variant_id: entry.variant_id || null,
                      applianceState: entry.applianceState
                        ? structuredClone(entry.applianceState)
                        : null,
                      counterState: entry.counterState
                        ? structuredClone(entry.counterState)
                        : null,
                    }
                  : c
              )
            : r
        );

        playSfx('pop', prev.settings);
        setLastPlacedKey(`${row},${col}`);
        pushToast(`Placed ${catalogItem?.name || 'item'} from Stash!`, 'emerald');

        const nextStash = prev.stash.filter((item) => item.stashId !== stashId);
        const matchesStack = (item) =>
          item.objectType === entry.objectType &&
          (item.theme_id || null) === (entry.theme_id || null) &&
          (item.variant_id || null) === (entry.variant_id || null);
        const nextStackItem = nextStash.find(matchesStack);
        const selectedStackConsumed =
          prev.selectedTool?.tab === 'stash' && prev.selectedTool.stashId === stashId;

        return {
          ...prev,
          grid: nextGrid,
          stash: nextStash,
          ...(selectedStackConsumed && {
            selectedTool: nextStackItem
              ? { ...prev.selectedTool, stashId: nextStackItem.stashId }
              : {
                  ...prev.selectedTool,
                  toolMode: 'select',
                  tab: null,
                  itemId: null,
                  baseType: null,
                  stashId: null,
                  theme_id: null,
                  variant_id: null,
                },
          }),
        };
      });
    },
    [pushToast]
  );

  const moveTileObject = useCallback((fromRow, fromCol, toRow, toCol) => {
    if (
      fromRow === toRow && fromCol === toCol ||
      fromRow < 0 || fromRow >= GRID_SIZE || fromCol < 0 || fromCol >= GRID_SIZE ||
      toRow < 0 || toRow >= GRID_SIZE || toCol < 0 || toCol >= GRID_SIZE
    ) return;

    setState((prev) => {
      const source = prev.grid?.[fromRow]?.[fromCol];
      const destination = prev.grid?.[toRow]?.[toCol];
      if (!source?.objectType || destination?.objectType) return prev;

      const nextGrid = prev.grid.map((row, rowIndex) =>
        row.map((cell, colIndex) => {
          if (rowIndex === fromRow && colIndex === fromCol) {
            return {
              ...cell,
              objectType: null,
              facing: 'S',
              theme_id: null,
              variant_id: null,
              applianceState: null,
              counterState: null,
            };
          }
          if (rowIndex === toRow && colIndex === toCol) {
            return {
              ...cell,
              objectType: source.objectType,
              facing: source.facing,
              theme_id: source.theme_id || null,
              variant_id: source.variant_id || null,
              applianceState: source.applianceState ? structuredClone(source.applianceState) : null,
              counterState: source.counterState ? structuredClone(source.counterState) : null,
            };
          }
          return cell;
        })
      );
      return { ...prev, grid: nextGrid };
    });
  }, []);

  const rotateObject = useCallback((row, col) => {
    setState((prev) => {
      const cell = prev.grid?.[row]?.[col];
      if (!cell || !cell.objectType) return prev;
      const facingOrder = cell.objectType === 'chair' ? CHAIR_FACING_ORDER : FACING_ORDER;
      const idx = facingOrder.indexOf(cell.facing);
      const nextFacing = facingOrder[(idx + 1) % facingOrder.length];

      const nextGrid = prev.grid.map((r, rIdx) =>
        rIdx === row
          ? r.map((c, cIdx) => (cIdx === col ? { ...c, facing: nextFacing } : c))
          : r
      );

      playSfx('rotate', prev.settings);
      return {
        ...prev,
        grid: nextGrid,
      };
    });
  }, []);

  const setFloorSwatch = useCallback((row, col, swatchId) => {
    setState((prev) => {
      if (prev.grid?.[row]?.[col]?.floorSwatch === swatchId) return prev;
      const nextGrid = prev.grid.map((r, rIdx) =>
        rIdx === row
          ? r.map((c, cIdx) => (cIdx === col ? { ...c, floorSwatch: swatchId } : c))
          : r
      );
      playSfx('pop', prev.settings);
      return {
        ...prev,
        grid: nextGrid,
      };
    });
  }, []);

  const restoreCafeLayout = useCallback((snapshot) => {
    if (!snapshot?.grid) return;
    setState((prev) => ({
      ...prev,
      grid: structuredClone(snapshot.grid),
      wallSwatch: snapshot.wallSwatch || prev.wallSwatch,
      wallSegments: structuredClone(snapshot.wallSegments || prev.wallSegments || {}),
      entrancePos:
        snapshot.entrancePos !== undefined ? structuredClone(snapshot.entrancePos) : prev.entrancePos,
      exitPos:
        snapshot.exitPos !== undefined ? structuredClone(snapshot.exitPos) : prev.exitPos,
      stash: structuredClone(snapshot.stash || prev.stash),
      player: { ...prev.player, gold: snapshot.gold ?? prev.player.gold },
    }));
  }, []);

  const setEntranceMarker = useCallback((pos) => {
    setState((prev) => {
      playSfx('pop', prev.settings);
      return {
        ...prev,
        entrancePos: pos ? { row: pos.row, col: pos.col, facing: pos.facing || 'S' } : null,
      };
    });
  }, []);

  const setExitMarker = useCallback((pos) => {
    setState((prev) => {
      playSfx('pop', prev.settings);
      return {
        ...prev,
        exitPos: pos ? { row: pos.row, col: pos.col, facing: pos.facing || 'S' } : null,
      };
    });
  }, []);

  const applyCafeTheme = useCallback((themeId) => {
    const floor = FLOOR_SWATCHES.find((item) => item.theme_id === themeId);
    const wall = WALL_SWATCHES.find(
      (item) => item.theme_id === themeId && item.variant_id === 'full_wall'
    );
    if (!floor || !wall) return;

    const wallSegments = Object.fromEntries(
      ['left', 'right'].flatMap((side) =>
        Array.from({ length: GRID_SIZE }, (_, index) => [`${side}-${index}`, wall.id])
      )
    );

    setState((prev) => ({
      ...prev,
      grid: prev.grid.map((row) =>
        row.map((cell) => {
          const variant =
            THEMED_PLACEABLE_ITEMS.find(
              (item) =>
                item.theme_id === themeId &&
                item.baseType === cell.objectType &&
                item.variant_id === cell.variant_id
            ) ||
            THEMED_PLACEABLE_ITEMS.find(
              (item) => item.theme_id === themeId && item.baseType === cell.objectType
            );
          if (!variant && !APPLIANCE_TYPES.includes(cell.objectType)) {
            return { ...cell, floorSwatch: floor.id };
          }
          return {
            ...cell,
            floorSwatch: floor.id,
            theme_id: variant?.theme_id || cell.theme_id || null,
            variant_id: variant?.variant_id || cell.variant_id || null,
          };
        })
      ),
      wallSwatch: wall.id,
      wallSegments,
    }));
  }, []);

  const buyTheme = useCallback(async (themeId) => {
    const result = await buyThemeRpc(themeId);
    setState((prev) => ({
      ...prev,
      player: { ...prev.player, gold: Number(result.gold), platinumCoins: Number(result.platinum_coins) },
      unlockedThemes: result.unlocked_themes || [...(prev.unlockedThemes || []), themeId],
    }));
    pushToast('Theme added to your collection!', 'emerald');
    return result;
  }, [pushToast]);

  const setWallSwatch = useCallback((swatchId, segmentKey = null) => {
    setState((prev) => ({
      ...prev,
      ...(segmentKey
        ? { wallSegments: { ...(prev.wallSegments || {}), [segmentKey]: swatchId } }
        : { wallSwatch: swatchId }),
    }));
  }, []);

  const upgradeAppliance = useCallback(
    (row, col) => {
      setState((prev) => {
        const cell = prev.grid?.[row]?.[col];
        if (!cell?.applianceState) return prev;
        const requiredLevel = cell.objectType === 'stove' ? 5 : cell.objectType === 'microwave' ? 10 : 0;
        if (requiredLevel && prev.player.level < requiredLevel && !prev.devUnlocksActive) {
          pushToast(`${cell.objectType === 'stove' ? 'Stove' : 'Microwave'} unlocks at level ${requiredLevel}.`, 'amber');
          return prev;
        }
        const currentLevel = cell.applianceState.level;
        if (currentLevel >= 6) {
          pushToast('Appliance is already at Max Level 6!', 'amber');
          return prev;
        }
        const cost = getApplianceUpgradeCost(currentLevel);
        if (prev.player.gold < cost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${cost} Gold to upgrade!`, 'rose');
          return prev;
        }

        const nextLevel = currentLevel + 1;
        const nextSlots = [
          ...cell.applianceState.slots,
          { recipeId: null, startedAt: null, completesAt: null },
        ];

        const nextGrid = prev.grid.map((r, rIdx) =>
          rIdx === row
            ? r.map((c, cIdx) =>
                cIdx === col
                  ? {
                      ...c,
                      applianceState: {
                        level: nextLevel,
                        slots: nextSlots,
                      },
                    }
                  : c
              )
            : r
        );

        playSfx('upgrade', prev.settings);
        pushToast(`Upgraded to Lv.${nextLevel} (+1 Slot)!`, 'emerald');

        return {
          ...prev,
          player: {
            ...prev.player,
            gold: prev.player.gold - cost,
          },
          grid: nextGrid,
          stats: {
            ...prev.stats,
            appliancesUpgraded: prev.stats.appliancesUpgraded + 1,
          },
        };
      });
    },
    [pushToast]
  );

  const startApplianceJob = useCallback(
    (row, col, slotIndex, recipeId) => {
      const startTime = Date.now();
      setState((prev) => {
        const cell = prev.grid?.[row]?.[col];
        if (!cell?.applianceState) return prev;
        const requiredLevel = cell.objectType === 'stove' ? 5 : cell.objectType === 'microwave' ? 10 : 0;
        if (requiredLevel && prev.player.level < requiredLevel && !prev.devUnlocksActive) {
          pushToast(`${cell.objectType === 'stove' ? 'Stove' : 'Microwave'} unlocks at level ${requiredLevel}.`, 'amber');
          return prev;
        }
        const slot = cell.applianceState.slots[slotIndex];
        if (!slot || slot.recipeId) return prev;

        const recipe = prev.recipes.find((r) => r.id === recipeId && r.unlocked);
        if (!recipe || recipe.appliance !== cell.objectType) return prev;

        // Check ingredient availability
        const missing = Object.entries(recipe.ingredients).find(([ingId, reqQty]) => {
          const item = prev.inventory.ingredients.find((i) => i.id === ingId);
          return !item || item.qty < reqQty;
        });

        if (missing) {
          playSfx('error', prev.settings);
          pushToast('Not enough ingredients in your satchel!', 'rose');
          return prev;
        }

        const linkedStation = APPLIANCE_WORKSTATION[cell.objectType] || null;
        const linkedCleanliness = linkedStation
          ? getStationCleanliness(prev.workstationCleanliness, linkedStation)
          : 100;
        if (linkedStation && linkedCleanliness <= 0) {
          playSfx('error', prev.settings);
          pushToast(`${WORKSTATION_LABELS[linkedStation]} is filthy — scrub it before cooking!`, 'rose');
          return prev;
        }

        const nextIngredients = prev.inventory.ingredients.map((item) => {
          const used = recipe.ingredients[item.id] || 0;
          return used > 0 ? { ...item, qty: item.qty - used } : item;
        });

        const activeChefs = getActiveStaffForRole(
          prev.staffRoster || [],
          prev.staffSlots || {},
          'Chef'
        );
        const speedPct = Math.min(
          30,
          activeChefs.reduce((sum, c) => sum + getStaffEffectiveStats(c).cookBonusPct, 0)
        );
        const effectiveDurationMs = Math.max(
          3000,
          Math.round(
            recipe.durationSec *
              1000 *
              (1 - speedPct / 100) *
              getCleanlinessSpeedMultiplier(linkedCleanliness)
          )
        );

        const nextSlots = cell.applianceState.slots.map((s, idx) =>
          idx === slotIndex
            ? {
                recipeId: recipe.id,
                startedAt: startTime,
                completesAt: startTime + effectiveDurationMs,
              }
            : s
        );

        const nextGrid = prev.grid.map((r, rIdx) =>
          rIdx === row
            ? r.map((c, cIdx) =>
                cIdx === col
                  ? {
                      ...c,
                      applianceState: {
                        ...c.applianceState,
                        slots: nextSlots,
                      },
                    }
                  : c
              )
            : r
        );

        playSfx('appliance-process', prev.settings);

        const nextRoster = prev.staffRoster;

        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            ingredients: nextIngredients,
          },
          grid: nextGrid,
          staffRoster: nextRoster,
          workstationCleanliness: linkedStation
            ? adjustCleanliness(prev.workstationCleanliness, linkedStation, -GRIME_PER_APPLIANCE_BATCH)
            : prev.workstationCleanliness,
          stats: {
            ...prev.stats,
            jobsStarted: prev.stats.jobsStarted + 1,
          },
        };
      });
    },
    [pushToast]
  );

  const collectApplianceBatch = useCallback(
    (applianceId, slotIndex) => {
      const collectTime = Date.now();
      setState((prev) => {
        const { row, col } = applianceId || {};
        if (!Number.isInteger(row) || !Number.isInteger(col)) return prev;
        const cell = prev.grid?.[row]?.[col];
        if (!cell?.applianceState) return prev;
        const slot = cell.applianceState.slots[slotIndex];
        if (!slot?.recipeId || !slot.completesAt || collectTime < slot.completesAt) return prev;

        const recipe = prev.recipes.find((r) => r.id === slot.recipeId);
        if (!recipe) return prev;
        const quantity = recipe.batchYield || 1;

        const nextSlots = cell.applianceState.slots.map((s, idx) =>
          idx === slotIndex ? { recipeId: null, startedAt: null, completesAt: null } : s
        );

        const nextGrid = prev.grid.map((r, rIdx) =>
          rIdx === row
            ? r.map((c, cIdx) =>
                cIdx === col
                  ? {
                      ...c,
                      applianceState: {
                        ...c.applianceState,
                        slots: nextSlots,
                      },
                    }
                  : c
              )
            : r
        );

        const isFirstDiscovery = !prev.firstDiscoveries?.[recipe.id];
        const bonusGold = isFirstDiscovery ? recipe.firstDiscoveryGold || 25 : 0;
        const bonusRep = isFirstDiscovery ? recipe.firstDiscoveryRep || 6 : 0;
        const nextPlayer = isFirstDiscovery
          ? applyDiscoveryProgression(prev.player, bonusGold, 0, bonusRep, true)
          : prev.player;

        playSfx('collect', prev.settings);
        pushToast(
          isFirstDiscovery
            ? `First Discovery! +${quantity} ${recipe.name} Stocked (+${bonusGold}G, +${bonusRep} Rep)`
            : `+${quantity} ${recipe.name} Stocked!`,
          isFirstDiscovery ? 'violet' : 'emerald'
        );

        return {
          ...prev,
          player: nextPlayer,
          grid: nextGrid,
          firstDiscoveries: isFirstDiscovery
            ? { ...(prev.firstDiscoveries || {}), [recipe.id]: { discoveredAt: collectTime, bonusGold, bonusRep } }
            : prev.firstDiscoveries,
          cafeStock: {
            ...prev.cafeStock,
            [recipe.id]: (prev.cafeStock?.[recipe.id] || 0) + quantity,
          },
          stats: {
            ...prev.stats,
            dishesStocked: (prev.stats.dishesStocked || 0) + 1,
            recipesDiscovered: isFirstDiscovery
              ? (prev.stats.recipesDiscovered || 0) + 1
              : prev.stats.recipesDiscovered || 0,
          },
          floatingPopups: [
            ...(prev.floatingPopups || []).slice(-6),
            {
              id: `pop_${collectTime}`,
              row,
              col,
              text: `+${quantity} ${recipe.name} Stocked!`,
              tone: 'emerald',
              expiresAt: collectTime + 2200,
            },
          ],
        };
      });
    },
    [pushToast]
  );

  const collectApplianceJob = collectApplianceBatch;

  const equipPet = useCallback(
    (petId) => {
      setState((prev) => {
        const target = prev.pets.find((p) => p.id === petId);
        if (!target) return prev;

        if (!target.unlocked) {
          if (prev.player.gold < target.cost) {
            playSfx('error', prev.settings);
            pushToast(`Need ${target.cost} Gold to adopt ${target.name}!`, 'rose');
            return prev;
          }
          playSfx('upgrade', prev.settings);
          pushToast(`Adopted & equipped ${target.name} (${target.bonusLabel})!`, 'emerald');
          return {
            ...prev,
            player: {
              ...prev.player,
              gold: prev.player.gold - target.cost,
            },
            pets: prev.pets.map((p) => (p.id === petId ? { ...p, unlocked: true } : p)),
            equippedPetId: petId,
          };
        }

        playSfx('pop', prev.settings);
        pushToast(`${target.name} is now roaming your café!`, 'emerald');
        return {
          ...prev,
          equippedPetId: petId,
        };
      });
    },
    [pushToast]
  );

  const upgradeStaffMember = useCallback(
    (staffId) => {
      setState((prev) => {
        const member = (prev.staffRoster || []).find((m) => m.id === staffId);
        if (!member) return prev;
        if (member.hired && member.level >= MAX_STAFF_LEVEL) {
          pushToast(`${member.name} is already at Max Lv. ${MAX_STAFF_LEVEL}!`, 'amber');
          return prev;
        }
        const cost = getStaffUpgradeCost(member);
        if (prev.player.gold < cost) {
          playSfx('error', prev.settings);
          pushToast(
            `Need ${cost} Gold to ${member.hired ? 'upgrade' : 'hire'} ${member.name}!`,
            'rose'
          );
          return prev;
        }

        const nextLevel = member.hired ? Math.min(MAX_STAFF_LEVEL, member.level + 1) : 1;
        const roleSlotKey = member.role.toLowerCase();
        const shouldAutoAssign =
          !member.hired && prev.staffSlots && !prev.staffSlots[roleSlotKey];

        playSfx('upgrade', prev.settings);
        pushToast(
          member.hired
            ? `${member.name} upgraded to Tier ${nextLevel}!`
            : `Hired ${member.name} (${member.role})!`,
          'emerald'
        );

        return {
          ...prev,
          player: { ...prev.player, gold: prev.player.gold - cost },
          staffRoster: prev.staffRoster.map((m) => {
            if (m.id !== staffId) return m;
            const baseStamina = m.baseStamina || m.maxStamina || 100;
            const maxStamina = Math.round(baseStamina * (1 + (nextLevel - 1) * 0.01));
            const baseTipsCap = m.baseTipsCap || m.tipsCap || 500;
            const tipsCap = getStaffTipsCap({ ...m, baseTipsCap, level: nextLevel });
            return {
              ...m,
              hired: true,
              level: nextLevel,
              staffXp: (m.staffXp || 0) + (member.hired ? 25 : 0),
              status: shouldAutoAssign ? 'Working' : member.hired ? m.status : 'Ready',
              capacity: m.capacity + (member.hired ? 1 : 0),
              baseStamina,
              maxStamina,
              stamina: member.hired
                ? Math.max(0, Math.min(maxStamina, Number(m.stamina ?? maxStamina)))
                : maxStamina,
              baseTipsCap,
              tipsCap,
              restStartedAt: null,
              restEndsAt: null,
              restStartStamina: null,
            };
          }),
          staffSlots: shouldAutoAssign
            ? { ...prev.staffSlots, [roleSlotKey]: staffId }
            : prev.staffSlots,
        };
      });
    },
    [pushToast]
  );

  const assignStaffSlot = useCallback(
    (slotKey, staffId) => {
      setState((prev) => {
        const member = (prev.staffRoster || []).find((m) => m.id === staffId);
        if (!member || !member.hired) return prev;
        if (slotKey !== 'bonus' && member.role.toLowerCase() !== slotKey) {
          pushToast(`${member.name} is a ${member.role}, not a ${slotKey}!`, 'rose');
          return prev;
        }
        if (slotKey === 'bonus' && !prev.staffSlots?.bonusUnlocked) return prev;

        const nextSlots = { ...prev.staffSlots };
        // Remove staffId from any previous slot so one critter isn't duplicated
        ['maid', 'cashier', 'waiter', 'chef', 'bonus'].forEach((k) => {
          if (nextSlots[k] === staffId) nextSlots[k] = null;
        });
        nextSlots[slotKey] = staffId;

        playSfx('pop', prev.settings);
        pushToast(`Assigned ${member.name} to ${slotKey.toUpperCase()} shift!`, 'emerald');

        return {
          ...prev,
          staffSlots: nextSlots,
          staffRoster: prev.staffRoster.map((m) =>
            m.id === staffId
              ? {
                  ...m,
                  status: 'Working',
                  restStartedAt: null,
                  restEndsAt: null,
                  restStartStamina: null,
                  checkoutJob: null,
                }
              : m
          ),
        };
      });
    },
    [pushToast]
  );

  const toggleStaffRest = useCallback(
    (staffId) => {
      const actionNow = Date.now();
      setState((prev) => {
        const member = (prev.staffRoster || []).find((m) => m.id === staffId);
        if (!member || !member.hired) return prev;
        const isResting = member.status === 'Resting';
        playSfx('pop', prev.settings);

        if (isResting) {
          pushToast(
            `${member.name} woke up early (${Math.round(member.stamina)}/${member.maxStamina} stamina).`,
            'amber'
          );
          return {
            ...prev,
            staffRoster: prev.staffRoster.map((m) =>
              m.id === staffId
                ? {
                    ...m,
                    status: 'Working',
                    restStartedAt: null,
                    restEndsAt: null,
                    restStartStamina: null,
                    checkoutJob: null,
                  }
                : m
            ),
          };
        }

        const restDurationMs = getStaffRestDurationMs(member);
        const seconds = Math.ceil(restDurationMs / 1000);
        pushToast(`${member.name} sent to rest (${seconds}s countdown).`, 'amber');
        return {
          ...prev,
          staffRoster: prev.staffRoster.map((m) =>
            m.id === staffId
              ? {
                  ...m,
                  status: 'Resting',
                  restStartedAt: actionNow,
                  restEndsAt: actionNow + restDurationMs,
                  restStartStamina: m.stamina,
                  checkoutJob: null,
                  sweepJob: null,
                }
              : m
          ),
        };
      });
    },
    [pushToast]
  );

  const recoverStaffStamina = useCallback(
    (staffId) => {
      setState((prev) => {
        const member = (prev.staffRoster || []).find((m) => m.id === staffId);
        if (!member || !member.hired) return prev;
        const cost = getStaminaRecoveryCost(member);
        if (cost <= 0) {
          pushToast(`${member.name} is already rested and at full stamina!`, 'amber');
          return prev;
        }
        if (prev.player.gold < cost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${cost} Gold to recover ${member.name}'s stamina!`, 'rose');
          return prev;
        }
        playSfx('sparkle', prev.settings);
        pushToast(`${member.name} recovered full stamina (-${cost}G)!`, 'emerald');
        return {
          ...prev,
          player: { ...prev.player, gold: prev.player.gold - cost },
          staffRoster: prev.staffRoster.map((m) =>
            m.id === staffId
              ? {
                  ...m,
                  stamina: m.maxStamina,
                  overworked: false,
                  workedMs: 0,
                  restStartedAt: null,
                  restEndsAt: null,
                  restStartStamina: null,
                  status: 'Working',
                }
              : m
          ),
        };
      });
    },
    [pushToast]
  );

  const toggleCafeOpen = useCallback(() => {
    setState((prev) => {
      const nextOpen = prev.cafeOpen === false;
      playSfx('pop', prev.settings);
      pushToast(
        nextOpen
          ? 'Café is now OPEN — welcoming woodland guests!'
          : 'Café is now CLOSED — no new guests will enter while staff rest.',
        nextOpen ? 'emerald' : 'amber'
      );
      return {
        ...prev,
        cafeOpen: nextOpen,
        ...(nextOpen ? { customerSpawnSeq: 0 } : {}),
      };
    });
  }, [pushToast]);

  const collectStaffTips = useCallback(
    (staffId) => {
      setState((prev) => {
        const member = (prev.staffRoster || []).find((m) => m.id === staffId);
        if (!member || member.tipsEarned <= 0) return prev;
        const amount = member.tipsEarned;
        playSfx('collection', prev.settings);
        pushToast(`Collected ${amount} Gold in tips from ${member.name}!`, 'amber');
        return {
          ...prev,
          player: applyProgression(prev.player, amount, 5, 0),
          staffRoster: prev.staffRoster.map((m) =>
            m.id === staffId ? { ...m, tipsEarned: 0 } : m
          ),
        };
      });
    },
    [pushToast]
  );

  const unlockBonusStaffSlot = useCallback(() => {
    setState((prev) => {
      const cost = prev.staffSlots?.bonusUnlockCost || 450;
      if (prev.staffSlots?.bonusUnlocked) return prev;
      if (prev.player.gold < cost) {
        playSfx('error', prev.settings);
        pushToast(`Need ${cost} Gold to unlock the 4th Staff Slot!`, 'rose');
        return prev;
      }
      playSfx('upgrade', prev.settings);
      pushToast('Unlocked 4th Working Staff Shift Slot!', 'emerald');
      return {
        ...prev,
        player: { ...prev.player, gold: prev.player.gold - cost },
        staffSlots: { ...prev.staffSlots, bonusUnlocked: true },
      };
    });
  }, [pushToast]);

  const upgradeStaff = useCallback(
    (staffId) => {
      if (staffId === 'maid') {
        upgradeStaffMember('staff_pip');
        return;
      }
      if (staffId === 'cashier') {
        upgradeStaffMember('staff_bramwell');
        return;
      }
      upgradeStaffMember(staffId);
    },
    [upgradeStaffMember]
  );

  const processCustomerPurchase = useCallback(
    (customerId) => {
      const purchasedAt = Date.now();
      setState((prev) => {
        const result = processCustomerPurchaseInState(prev, customerId, purchasedAt);
        if (result.purchase) {
          const item = result.purchase.items[0];
          const recipe = prev.recipes.find((entry) => entry.id === item.recipeId);
          pushToast(
            `${result.purchase.unitsBought} ${recipe?.name || 'treat'} purchased from the display!`,
            'emerald'
          );
          return {
            ...result.state,
            stats: {
              ...prev.stats,
              dishesServed: (prev.stats.dishesServed || 0) + result.purchase.unitsBought,
              unitsSold: (prev.stats.unitsSold || 0) + result.purchase.unitsBought,
            },
          };
        }
        return result.state;
      });
    },
    [pushToast]
  );

  const checkoutCustomer = useCallback(
    (customerId) => {
      const checkoutTime = Date.now();
      setState((prev) => {
        const guest = (prev.customers || []).find(
          (c) => c.id === customerId && c.state === 'paying'
        );
        if (!guest) return prev;
        const hasCounter = prev.grid.flat().some((cell) => cell.objectType === 'counter');
        if (!hasCounter) {
          pushToast('Missing Counter — checkout disabled!', 'rose');
          return prev;
        }
        const purchase = getCustomerPurchaseDetails(
          guest,
          prev.recipes,
          prev.firstDiscoveries
        );
        const varietyRep = getMenuVarietyRep(purchase, prev.recentCafeSales);
        const pet = prev.pets.find((p) => p.id === prev.equippedPetId);
        const petGoldPct = pet?.bonusType === 'gold' ? pet.bonusPct : 0;
        const petRepMult = pet?.bonusType === 'rep' ? 1 + pet.bonusPct / 100 : 1;
        const petXpPct = pet?.bonusType === 'xp' ? pet.bonusPct : 0;
        const activeCashiers = getActiveStaffForRole(
          prev.staffRoster || [],
          prev.staffSlots || {},
          'Cashier'
        );
        const cashierGoldPct = activeCashiers.reduce(
          (sum, c) => sum + getStaffEffectiveStats(c).goldBonusPct,
          0
        );

        const earnedGold = Math.round(purchase.gold * (1 + (petGoldPct + cashierGoldPct) / 100));
        const whimTrack = trackChefsWhimSale(prev.chefsWhim, purchase.items, prev.recipes);
        const ecoStatus = getGardenEcosystemStatus(prev.gardenTiles, prev.inventory?.seeds, checkoutTime);
        const spatial = getCafeSpatialBonuses(prev);
        const harmonyMult = 1 + (spatial.themeHarmony.repBonusPct || 0) / 100;
        const earnedRep = Math.round(purchase.rep * varietyRep.multiplier * petRepMult * harmonyMult) + whimTrack.trioBonusRep + ecoStatus.farmFreshRepBonus;
        const earnedXp = Math.round(purchase.xp * (1 + petXpPct / 100));

        playSfx('collection', prev.settings);
        pushToast(
          purchase.isCombo
            ? `Food + Brew Combo (+20% Tip)! +${earnedGold}G from ${guest.name}`
            : `Checked out ${guest.name}! +${earnedGold}G for ${purchase.units} treats`,
          'emerald'
        );
        if (whimTrack.trioBonusRep > 0) {
          pushToast("Daily Chef's Whim Cozy Trio Complete! +25 Reputation!", 'violet');
        }

        return {
          ...prev,
          player: applyProgression(prev.player, earnedGold, earnedXp, earnedRep),
          recentCafeSales: varietyRep.recentCafeSales,
          activityLog: appendActivityLog(
            prev.activityLog,
            `+${earnedGold}G — ${purchase.units} treat${purchase.units === 1 ? '' : 's'} sold to ${guest.name} (+${earnedXp} XP, +${earnedRep} Rep)`,
            checkoutTime
          ),
          chefsWhim: whimTrack.chefsWhim,
          customers: prev.exitPos
            ? prev.customers.map((c) =>
                c.id === customerId
                  ? { ...c, state: 'leaving', leavingAt: checkoutTime, thought: 'Bye-bye!' }
                  : c
              )
            : prev.customers.filter((c) => c.id !== customerId),
          staffRoster: (prev.staffRoster || []).map((m) =>
            m.checkoutJob?.customerId === customerId
              ? { ...m, checkoutJob: null, status: 'Ready' }
              : m
          ),
          floatingPopups: [
            ...(prev.floatingPopups || []).slice(-6),
            {
              id: `pop_${checkoutTime}`,
              row: guest.row,
              col: guest.col,
              text: purchase.isCombo
                ? `+${earnedGold}G (+20% Combo Tip!)`
                : `+${earnedGold}G · ${purchase.units} treats`,
              tone: 'emerald',
              expiresAt: checkoutTime + 2200,
            },
          ],
        };
      });
    },
    [pushToast]
  );

  const cleanSparkle = useCallback(
    (sparkleId) => {
      const cleanTime = Date.now();
      setState((prev) => {
        const target = prev.sparkles.find((s) => s.id === sparkleId);
        if (!target) return prev;
        const pet = prev.pets.find((p) => p.id === prev.equippedPetId);
        const repMult = pet?.bonusType === 'rep' ? 1 + pet.bonusPct / 100 : 1;
        const gainedGold = 10;
        const gainedRep = Math.max(1, Math.round(3 * repMult));

        playSfx('clean-sweep', prev.settings);
        pushToast(`Cleaned floor stain! +${gainedGold}G +${gainedRep} Rep`, 'emerald');

        return {
          ...prev,
          sparkles: prev.sparkles.filter((s) => s.id !== sparkleId),
          player: applyProgression(prev.player, gainedGold, 5, gainedRep),
          stats: {
            ...prev.stats,
            sparklesCleaned: prev.stats.sparklesCleaned + 1,
          },
          floatingPopups: [
            ...(prev.floatingPopups || []).slice(-6),
            {
              id: `pop_${cleanTime}`,
              row: target.row,
              col: target.col,
              text: `+${gainedGold}G +${gainedRep} Rep!`,
              tone: 'emerald',
              expiresAt: cleanTime + 2200,
            },
          ],
        };
      });
    },
    [pushToast]
  );

  // --- Market Actions ---
  const buyMarketItem = useCallback(
    (shelfKey, slotId) => {
      const buyTime = Date.now();
      setState((prev) => {
        const shelf = prev.market?.[shelfKey] || [];
        const slot = shelf.find((s) => s.slotId === slotId);
        if (!slot || (shelfKey === 'bottomShelf' && !slot.unlocked)) return prev;
        if (slot.stock <= 0) {
          playSfx('error', prev.settings);
          pushToast('Out of stock! Wait for restock or refresh.', 'rose');
          return prev;
        }
        if (prev.player.gold < slot.price) {
          playSfx('error', prev.settings);
          pushToast(`Need ${slot.price} Gold to buy ${slot.name}!`, 'rose');
          return prev;
        }
        const rewards = [
          {
            type: slot.itemType,
            id: slot.itemId,
            name: slot.name,
            icon: slot.icon,
            qty: slot.bundleQty,
          },
        ];
        if (!hasStorageSpaceForRewards(prev.inventory, prev.grid, rewards, prev.ignoreInventoryLimit)) {
          const cap = getStorageCapacity(prev.grid);
          const usage = countStorageUsage(prev.inventory);
          playSfx('error', prev.settings);
          pushToast(
            `Storage full (${usage.totalUsed}/${cap.total})! Place storage or compost spoiled food.`,
            'rose'
          );
          return prev;
        }

        const nextInventory = addInventoryItems(prev.inventory, rewards, prev.grid);

        const nextStock = slot.stock - 1;
        const nextShelf = shelf.map((s) =>
          s.slotId === slotId
            ? {
                ...s,
                stock: nextStock,
                restockAt: nextStock === 0 ? buyTime + (s.restockSec || 25) * 1000 : s.restockAt,
              }
            : s
        );

        playSfx('pop', prev.settings);
        pushToast(`Bought x${slot.bundleQty} ${slot.name} (-${slot.price}G)`, 'emerald');

        return {
          ...prev,
          player: { ...prev.player, gold: prev.player.gold - slot.price },
          inventory: nextInventory,
          market: {
            ...prev.market,
            [shelfKey]: nextShelf,
          },
        };
      });
    },
    [pushToast]
  );

  const refreshMarket = useCallback(() => {
    const refreshTime = Date.now();
    setState((prev) => {
      const cost = prev.market?.refreshCost || 50;
      if (prev.player.gold < cost) {
        playSfx('error', prev.settings);
        pushToast(`Need ${cost} Gold to refresh the Market!`, 'rose');
        return prev;
      }
      const shuffled = [...MARKET_TOP_CATALOG].sort(() => Math.random() - 0.5).slice(0, 6);
      playSfx('upgrade', prev.settings);
      pushToast('Market shelves refreshed with fresh woodland stock!', 'emerald');
      return {
        ...prev,
        player: { ...prev.player, gold: prev.player.gold - cost },
        market: {
          ...prev.market,
          nextGlobalRestockAt: refreshTime + 90_000,
          topShelf: shuffled.map((item, idx) => ({
            ...item,
            slotId: `mkt_top_${idx + 1}`,
            stock: item.maxStock,
            restockAt: null,
          })),
          bottomShelf: (prev.market?.bottomShelf || []).map((slot) => ({
            ...slot,
            stock: slot.maxStock,
            restockAt: null,
          })),
        },
      };
    });
  }, [pushToast]);

  const instantRestockMarketSlot = useCallback(
    (shelfKey, slotId) => {
      setState((prev) => {
        const shelf = prev.market?.[shelfKey] || [];
        const slot = shelf.find((s) => s.slotId === slotId);
        if (!slot) return prev;
        const cost = 20;
        if (prev.player.gold < cost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${cost} Gold for instant restock!`, 'rose');
          return prev;
        }
        playSfx('pop', prev.settings);
        pushToast(`Restocked ${slot.name}!`, 'emerald');
        return {
          ...prev,
          player: { ...prev.player, gold: prev.player.gold - cost },
          market: {
            ...prev.market,
            [shelfKey]: shelf.map((s) =>
              s.slotId === slotId ? { ...s, stock: s.maxStock, restockAt: null } : s
            ),
          },
        };
      });
    },
    [pushToast]
  );

  const unlockMarketSlot = useCallback(
    (slotId) => {
      setState((prev) => {
        const slot = (prev.market?.bottomShelf || []).find((s) => s.slotId === slotId);
        if (!slot || slot.unlocked) return prev;
        if (prev.player.gold < slot.unlockCost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${slot.unlockCost.toLocaleString()} Gold to unlock this shelf!`, 'rose');
          return prev;
        }
        playSfx('upgrade', prev.settings);
        pushToast(`Unlocked Market Shelf: ${slot.name}!`, 'emerald');
        return {
          ...prev,
          player: { ...prev.player, gold: prev.player.gold - slot.unlockCost },
          market: {
            ...prev.market,
            bottomShelf: prev.market.bottomShelf.map((s) =>
              s.slotId === slotId ? { ...s, unlocked: true, stock: s.maxStock } : s
            ),
          },
        };
      });
    },
    [pushToast]
  );

  const plantSeed = useCallback(
    (plotId, seedId) => {
      const plantedAt = Date.now();
      setState((prev) => {
        const plot = prev.gardenPlots.find((item) => item.id === plotId);
        const seed = prev.inventory.seeds.find((item) => item.id === seedId);
        if (!plot || plot.seedId || !seed || seed.qty < 1) return prev;
        const plotNumber = Number(String(plotId).match(/(\d+)$/)?.[1] || 1);
        const plotLevel = plotNumber === 2 ? 3 : plotNumber === 3 ? 7 : plotNumber === 4 ? 10 : 1;
        if (prev.player.level < plotLevel && !prev.devUnlocksActive) {
          pushToast(`Garden Plot ${plotNumber} unlocks at level ${plotLevel}.`, 'amber');
          return prev;
        }

        pushToast(`Planted ${seed.name}!`, 'emerald');
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            seeds: prev.inventory.seeds.map((item) =>
              item.id === seedId ? { ...item, qty: item.qty - 1 } : item
            ),
          },
          gardenPlots: prev.gardenPlots.map((item) =>
            item.id === plotId
              ? {
                  ...item,
                  seedId,
                  startedAt: plantedAt,
                  completesAt: plantedAt + (seed.growSeconds || 30) * 1000,
                  tended: false,
                }
              : item
          ),
        };
      });
    },
    [pushToast]
  );

  const tendPlot = useCallback(
    (plotId) => {
      const tendedAt = Date.now();
      setState((prev) => {
        const plot = prev.gardenPlots.find((item) => item.id === plotId);
        if (!plot?.seedId || plot.tended || plot.completesAt <= tendedAt) return prev;
        const remainingMs = plot.completesAt - tendedAt;

        pushToast('Watered the plot! Growth sped up by 25%.', 'emerald');
        return {
          ...prev,
          gardenPlots: prev.gardenPlots.map((item) =>
            item.id === plotId
              ? { ...item, completesAt: tendedAt + Math.round(remainingMs * 0.75), tended: true }
              : item
          ),
        };
      });
    },
    [pushToast]
  );

  const harvestPlot = useCallback(
    (plotId) => {
      const harvestedAt = Date.now();
      setState((prev) => {
        const plot = prev.gardenPlots.find((item) => item.id === plotId);
        const seed = plot && prev.inventory.seeds.find((item) => item.id === plot.seedId);
        if (!plot?.seedId || !seed || plot.completesAt > harvestedAt) return prev;

        const crop = HARVEST_CROPS[seed.ingredientId];
        if (!crop) {
          pushToast('This crop has no harvest data yet.', 'rose');
          return prev;
        }
        const quantity = 1 + Math.floor(Math.random() * 3);
        const harvest = {
          type: 'ingredient',
          id: seed.ingredientId,
          ...crop,
          qty: quantity,
          harvested: true,
        };
        if (!hasStorageSpaceForRewards(prev.inventory, prev.grid, [harvest], prev.ignoreInventoryLimit)) {
          const cap = getStorageCapacity(prev.grid);
          const usage = countStorageUsage(prev.inventory);
          playSfx('error', prev.settings);
          pushToast(
            `Storage full (${usage.totalUsed}/${cap.total})! Place storage or compost spoiled food.`,
            'rose'
          );
          return prev;
        }
        let nextInventory = addInventoryItems(prev.inventory, [harvest], prev.grid);
        nextInventory = {
          ...nextInventory,
          ingredients: nextInventory.ingredients.map((item) =>
            item.id === seed.ingredientId ? { ...item, harvested: true } : item
          ),
        };

        const foundRune = Math.random() < 0.25;
        if (foundRune) {
          nextInventory = addInventoryItems(nextInventory, [{ type: 'rune', ...WILD_RUNE }]);
        }

        pushToast(
          `Harvested ${quantity} ${crop.name}${foundRune ? ' and unearthed a Wild Rune!' : '!'}`,
          foundRune ? 'violet' : 'emerald'
        );
        return {
          ...prev,
          inventory: nextInventory,
          gardenPlots: prev.gardenPlots.map((item) =>
            item.id === plotId
              ? { ...item, seedId: null, startedAt: null, completesAt: null, tended: false }
              : item
          ),
          stats: { ...prev.stats, gardenHarvests: prev.stats.gardenHarvests + 1 },
        };
      });
    },
    [pushToast]
  );

  const forageWildThicket = useCallback(() => {
    const foragedAt = Date.now();
    setState((prev) => {
      if (prev.wildForageReadyAt > foragedAt) {
        const seconds = Math.ceil((prev.wildForageReadyAt - foragedAt) / 1000);
        pushToast(`The thicket needs ${seconds}s to regrow its gifts.`, 'amber');
        return prev;
      }

      const wildCropIds = [
        'honeyberry',
        'golden_wheat',
        'starlight_mint',
        'sunstone_fruit',
        'bramble_fig',
        'ember_thyme',
        'starflower',
        'mooncap',
        'glowcap_mushroom',
        'velvet_morel',
      ];
      const ingredientId = wildCropIds[Math.floor(Math.random() * wildCropIds.length)];
      const crop = HARVEST_CROPS[ingredientId] || INGREDIENT_CATALOG.honeyberry;
      const seedId = crop.seedId || 'seed_honeyberry';
      const seed =
        prev.inventory.seeds.find((item) => item.id === seedId) ||
        EXTRA_SEEDS_CATALOG[seedId] ||
        prev.inventory.seeds[0];
      const ingQty = 1 + Math.floor(Math.random() * 2);
      const ingReward = {
        type: 'ingredient',
        id: ingredientId,
        ...crop,
        qty: ingQty,
        harvested: true,
      };
      const canStoreIng = hasStorageSpaceForRewards(
        prev.inventory,
        prev.grid,
        [ingReward],
        prev.ignoreInventoryLimit
      );
      const rewards = [{ type: 'seed', ...seed, qty: 1 }];
      if (canStoreIng) rewards.push(ingReward);
      let nextInventory = addInventoryItems(prev.inventory, rewards, prev.grid);
      const foundRune = Math.random() < 0.2;
      if (foundRune) {
        nextInventory = addInventoryItems(nextInventory, [
          { type: 'rune', ...prev.inventory.runes.find((item) => item.id === 'rune_verdant'), qty: 1 },
        ], prev.grid);
      }

      pushToast(
        canStoreIng
          ? `Foraged a seed pouch and wild ${crop.name}${foundRune ? ' with a base rune!' : '.'}`
          : `Foraged a seed pouch! (Storage full — ${crop.name} left in thicket)`,
        foundRune ? 'violet' : canStoreIng ? 'emerald' : 'amber'
      );
      return {
        ...prev,
        inventory: {
          ...nextInventory,
          ingredients: nextInventory.ingredients.map((item) =>
            item.id === ingredientId ? { ...item, harvested: true } : item
          ),
        },
        wildForageReadyAt: foragedAt + WILD_FORAGE_COOLDOWN_MS,
        stats: { ...prev.stats, wildForages: prev.stats.wildForages + 1 },
      };
    });
  }, [pushToast]);

  const experimentCook = useCallback(
    (ingredientIds, stationWing = null, batchCount = 1) => {
      setState((prev) => {
        if (stationWing === 'cook' && prev.player.level < 5 && !prev.devUnlocksActive) {
          pushToast('Cook station unlocks at level 5.', 'amber');
          return prev;
        }
        const wingId = stationWing === 'cook' ? 'cook' : 'bake';
        if (getStationCleanliness(prev.workstationCleanliness, wingId) <= 0) {
          pushToast(`${WORKSTATION_LABELS[wingId]} is filthy — scrub it before crafting!`, 'rose');
          return prev;
        }
        const requestedBatch = Math.max(1, Math.min(99, Math.floor(Number(batchCount) || 1)));
        if (
          !Array.isArray(ingredientIds) ||
          ingredientIds.length < 2 ||
          ingredientIds.length > 4
        ) {
          pushToast('Choose 2–4 ingredients you have in your pantry.', 'rose');
          return prev;
        }

        const sortedInput = sortItemIds(ingredientIds);
        const catalogRecipe = COOK_RECIPES.find(
          (recipe) =>
            (stationWing ? recipe.stationWing === stationWing : recipe.stationWing === 'bake' || recipe.stationWing === 'cook') &&
            sortItemIds(recipe.ingredients) === sortedInput
        );

        const isFirstDiscovery = Boolean(catalogRecipe && !prev.firstDiscoveries?.[catalogRecipe.id]);
        const safeBatch = catalogRecipe && !isFirstDiscovery ? requestedBatch : 1;

        if (!hasInventoryItems({ ingredients: prev.inventory.ingredients }, ingredientIds, safeBatch)) {
          pushToast(
            safeBatch > 1
              ? `Not enough ingredients in your pantry for ×${safeBatch} batches.`
              : 'Choose 2–4 ingredients you have in your pantry.',
            'rose'
          );
          return prev;
        }

        const nextInventory = consumeInventoryItems(prev.inventory, ingredientIds, safeBatch);
        let nextPlayer = prev.player;
        let nextFirstDiscoveries = prev.firstDiscoveries || {};
        let nextRecipes = prev.recipes;
        let nextCafeStock = prev.cafeStock || {};
        let result;
        let stats = prev.stats;

        if (catalogRecipe && isFirstDiscovery) {
          const bonusGold = catalogRecipe.firstDiscoveryGold || 30;
          const bonusRep = catalogRecipe.firstDiscoveryRep || 8;
          const batchQty = catalogRecipe.batchYield || 1;
          nextPlayer = applyDiscoveryProgression(
            prev.player,
            bonusGold,
            catalogRecipe.xpReward || 12,
            bonusRep,
            true
          );
          nextFirstDiscoveries = {
            ...nextFirstDiscoveries,
            [catalogRecipe.id]: { discoveredAt: Date.now(), bonusGold, bonusRep },
          };
          nextRecipes = prev.recipes.map((r) =>
            r.id === catalogRecipe.id ? { ...r, unlocked: true } : r
          );
          nextCafeStock = {
            ...nextCafeStock,
            [catalogRecipe.id]: (nextCafeStock[catalogRecipe.id] || 0) + batchQty,
          };
          stats = {
            ...stats,
            recipesDiscovered: (prev.stats.recipesDiscovered || 0) + 1,
            dishesStocked: (prev.stats.dishesStocked || 0) + 1,
          };
          playSfx('cook-bake-reveal', prev.settings);
          result = {
            id: Date.now(),
            type: 'discovery',
            recipeId: catalogRecipe.id,
            batchCount: 1,
            yieldQty: batchQty,
            message: `First ${catalogRecipe.stationWing === 'cook' ? 'Cook' : 'Bake'} Discovery! +${batchQty} stocked to Café & Recipe Pantry, +${bonusGold} Gold & +${bonusRep} Rep. Unlocked for your ${catalogRecipe.applianceType.replace('_', ' ')}!`,
          };
          pushToast(`Discovered ${catalogRecipe.name}! (+${bonusGold}G, +${bonusRep} Rep)`, 'violet');
        } else if (catalogRecipe) {
          const batchQty = (catalogRecipe.batchYield || 1) * safeBatch;
          const sampleXp = Math.max(2, Math.round((catalogRecipe.xpReward || 10) / 2)) * safeBatch;
          const sampleRep = safeBatch;
          nextPlayer = applyProgression(prev.player, 0, sampleXp, sampleRep);
          nextRecipes = prev.recipes.map((r) =>
            r.id === catalogRecipe.id ? { ...r, unlocked: true } : r
          );
          nextCafeStock = {
            ...nextCafeStock,
            [catalogRecipe.id]: (nextCafeStock[catalogRecipe.id] || 0) + batchQty,
          };
          stats = {
            ...stats,
            dishesStocked: (prev.stats.dishesStocked || 0) + safeBatch,
          };
          playSfx('cook-bake-reveal', prev.settings);
          result = {
            id: Date.now(),
            type: 'sample',
            recipeId: catalogRecipe.id,
            batchCount: safeBatch,
            yieldQty: batchQty,
            message: `Prepared +${batchQty} ${catalogRecipe.name}${safeBatch > 1 ? ` (×${safeBatch} batch)` : ''} onto your Café Display Counter & Recipe Pantry! (+${sampleXp} XP, +${sampleRep} Rep)`,
          };
          pushToast(`Prepared +${batchQty} ${catalogRecipe.name} for Café!`, 'emerald');
        } else {
          playSfx('failed-discovery', prev.settings);
          result = {
            id: Date.now(),
            type: 'no_discovery',
            recipeId: null,
            message: `Those ingredients didn't match any ${stationWing === 'cook' ? 'cooking' : 'baking'} recipe. Try a different combination!`,
          };
          pushToast('No discovery — try a different ingredient combination.', 'amber');
        }

        return {
          ...prev,
          player: nextPlayer,
          inventory: { ...prev.inventory, ingredients: nextInventory.ingredients },
          recipes: nextRecipes,
          cafeStock: nextCafeStock,
          firstDiscoveries: nextFirstDiscoveries,
          workstationCleanliness: adjustCleanliness(
            prev.workstationCleanliness,
            wingId,
            -getCraftGrime(safeBatch)
          ),
          stats,
          lastCookResult: result,
        };
      });
    },
    [pushToast]
  );

  const synthesizeApothecary = useCallback(
    (inputIds, batchCount = 1) => {
      setState((prev) => {
        if (prev.player.level < 3 && !prev.devUnlocksActive) {
          pushToast('Cauldron unlocks at level 3.', 'amber');
          return prev;
        }
        if (getStationCleanliness(prev.workstationCleanliness, 'cauldron') <= 0) {
          pushToast('Brew Cauldron is filthy — scrub it before brewing!', 'rose');
          return prev;
        }
        const requestedBatch = Math.max(1, Math.min(99, Math.floor(Number(batchCount) || 1)));
        if (
          !Array.isArray(inputIds) ||
          inputIds.length < 2 ||
          inputIds.length > 6
        ) {
          pushToast('Choose 2–6 plants, reagents, or coffee beans from your satchel.', 'rose');
          return prev;
        }

        const sortedInput = sortItemIds(inputIds);

        // 1) Check Cauldron Brews (Coffee & Elixirs -> stocks straight onto Café Counter & Recipe Pantry!)
        const brewRecipe = COOK_RECIPES.find(
          (entry) =>
            entry.fantasyType === 'cauldron_brews' && sortItemIds(entry.ingredients) === sortedInput
        );
        if (brewRecipe) {
          const isFirstDiscovery = !prev.firstDiscoveries?.[brewRecipe.id];
          const safeBatch = isFirstDiscovery ? 1 : requestedBatch;
          if (!hasInventoryItems(prev.inventory, inputIds, safeBatch)) {
            pushToast(
              safeBatch > 1
                ? `Not enough reagents in your pantry for ×${safeBatch} brews.`
                : 'Choose 2–6 plants, reagents, or coffee beans from your satchel.',
              'rose'
            );
            return prev;
          }
          const consumed = consumeInventoryItems(prev.inventory, inputIds, safeBatch);
          const bonusGold = isFirstDiscovery ? brewRecipe.firstDiscoveryGold || 35 : 0;
          const bonusRep = isFirstDiscovery ? brewRecipe.firstDiscoveryRep || 8 : 3 * safeBatch;
          const batchQty = (brewRecipe.batchYield || 3) * safeBatch;
          const xpGain = (brewRecipe.xpReward || 14) * safeBatch;
          playSfx('brew-reveal', prev.settings);
          pushToast(
            isFirstDiscovery
              ? `First Brew Discovery! +${batchQty} ${brewRecipe.name} stocked to Café (+${bonusGold}G, +${bonusRep} Rep)`
              : `Brewed +${batchQty} ${brewRecipe.name}${safeBatch > 1 ? ` (×${safeBatch} batch)` : ''} onto Café Display Counter!`,
            isFirstDiscovery ? 'violet' : 'emerald'
          );
          return {
            ...prev,
            player: applyDiscoveryProgression(prev.player, bonusGold, xpGain, bonusRep, isFirstDiscovery),
            inventory: consumed,
            recipes: prev.recipes.map((r) =>
              r.id === brewRecipe.id ? { ...r, unlocked: true } : r
            ),
            cafeStock: {
              ...prev.cafeStock,
              [brewRecipe.id]: (prev.cafeStock?.[brewRecipe.id] || 0) + batchQty,
            },
            workstationCleanliness: adjustCleanliness(
              prev.workstationCleanliness,
              'cauldron',
              -getCraftGrime(safeBatch)
            ),
            firstDiscoveries: isFirstDiscovery
              ? {
                  ...(prev.firstDiscoveries || {}),
                  [brewRecipe.id]: { discoveredAt: Date.now(), bonusGold, bonusRep },
                }
              : prev.firstDiscoveries,
            lastApothecaryResult: {
              id: Date.now(),
              type: 'brew',
              artType: 'recipe',
              artId: brewRecipe.id,
              isNewDiscovery: isFirstDiscovery,
              batchCount: safeBatch,
              yieldQty: batchQty,
              stars: isFirstDiscovery ? 5 : 4,
              name: safeBatch > 1 ? `${brewRecipe.name} ×${batchQty}` : brewRecipe.name,
              icon: brewRecipe.emoji,
              badge: 'Cauldron Brew · Café Stock',
              message: `+${batchQty} stocked onto Café Counter & Recipe Pantry! Pair with food for +20% Gold Combo Tips.`,
            },
            stats: {
              ...prev.stats,
              syntheses: (prev.stats.syntheses || 0) + safeBatch,
              dishesStocked: (prev.stats.dishesStocked || 0) + safeBatch,
              recipesDiscovered: isFirstDiscovery
                ? (prev.stats.recipesDiscovered || 0) + 1
                : prev.stats.recipesDiscovered || 0,
            },
          };
        }

        // 2) Check Cauldron Flora Evolution & Pantry Synthesis formulas
        const formula = CAULDRON_FORMULAS.find((entry) => sortItemIds(entry.inputs) === sortedInput);
        if (!formula) {
          if (!hasInventoryItems(prev.inventory, inputIds, 1)) {
            pushToast('Choose 2–6 plants, reagents, or coffee beans from your satchel.', 'rose');
            return prev;
          }
          const consumed = consumeInventoryItems(prev.inventory, inputIds, 1);
          playSfx('failed-discovery', prev.settings);
          pushToast('No discovery — try a different combination of reagents.', 'amber');
          return {
            ...prev,
            inventory: consumed,
            workstationCleanliness: adjustCleanliness(
              prev.workstationCleanliness,
              'cauldron',
              -getCraftGrime(1)
            ),
            lastApothecaryResult: {
              id: Date.now(),
              type: 'no_discovery',
              artType: 'none',
              isNewDiscovery: false,
              stars: 0,
              name: 'No Discovery',
              icon: '🫧',
              badge: 'No Match',
              message: "Those reagents didn't match any cauldron brew or synthesis formula. Try a different combination!",
            },
          };
        }

        const alreadyDiscovered =
          Boolean(prev.firstDiscoveries?.[formula.id]) ||
          Boolean(prev.firstDiscoveries?.[formula.output?.id]) ||
          (prev.discoveredCombinations || []).some((c) => c.formulaId === formula.id);
        const safeBatch = alreadyDiscovered ? requestedBatch : 1;

        if (!hasInventoryItems(prev.inventory, inputIds, safeBatch)) {
          pushToast(
            safeBatch > 1
              ? `Not enough reagents in your pantry for ×${safeBatch} syntheses.`
              : 'Choose 2–6 plants, reagents, or coffee beans from your satchel.',
            'rose'
          );
          return prev;
        }

        const consumed = consumeInventoryItems(prev.inventory, inputIds, safeBatch);
        const output = { ...formula.output, type: formula.output.type, qty: safeBatch };
        const nextInventory = addInventoryItems(consumed, [output], prev.grid);
        const outputLabel = formula.output.name;
        const destinationLabel =
          formula.output.type === 'seed'
            ? 'Seed Pouches'
            : formula.output.type === 'rune'
              ? 'Arcane Runes'
              : 'Pantry Inventory';
        playSfx('brew-reveal', prev.settings);
        pushToast(`Synthesized +${safeBatch} ${outputLabel} into ${destinationLabel}!`, 'violet');
        const outputId = formula.output.ingredientId || formula.output.id;
        return {
          ...prev,
          player: applyDiscoveryProgression(
            prev.player,
            0,
            alreadyDiscovered ? 8 * safeBatch : 18,
            alreadyDiscovered ? 2 * safeBatch : 6,
            !alreadyDiscovered
          ),
          inventory: nextInventory,
          firstDiscoveries: alreadyDiscovered
            ? prev.firstDiscoveries
            : {
                ...(prev.firstDiscoveries || {}),
                [formula.id]: { discoveredAt: Date.now(), bonusGold: 0, bonusRep: 6 },
                [formula.output.id]: { discoveredAt: Date.now(), linkedOutput: true },
                ...(outputId && outputId !== formula.output.id
                  ? { [outputId]: { discoveredAt: Date.now(), linkedOutput: true } }
                  : {}),
              },
          discoveredCombinations: [
            ...prev.discoveredCombinations,
            {
              id: `${formula.id}_${Date.now()}`,
              formulaId: formula.id,
              inputs: [...inputIds],
              output: { type: formula.output.type, id: formula.output.id, name: outputLabel, qty: safeBatch },
              createdAt: Date.now(),
            },
          ],
          lastApothecaryResult: {
            id: Date.now(),
            type: 'formula',
            artType: formula.output.type,
            artId: formula.output.id,
            isNewDiscovery: !alreadyDiscovered,
            batchCount: safeBatch,
            yieldQty: safeBatch,
            stars: 4,
            name: safeBatch > 1 ? `${outputLabel} ×${safeBatch}` : outputLabel,
            icon: formula.output.icon,
            badge: formula.output.type === 'seed' ? 'Evolved Flora Seed' : 'Rare Pantry Good',
            message: `+${safeBatch} added to ${destinationLabel}! ${formula.output.note || ''}`.trim(),
          },
          workstationCleanliness: adjustCleanliness(
            prev.workstationCleanliness,
            'cauldron',
            -getCraftGrime(safeBatch)
          ),
          stats: { ...prev.stats, syntheses: (prev.stats.syntheses || 0) + safeBatch },
        };
      });
    },
    [pushToast]
  );

  const inscribeRune = useCallback(
    (inputIds, batchCount = 1) => {
      setState((prev) => {
        if (prev.player.level < 7 && !prev.devUnlocksActive) {
          pushToast('Rune Altar unlocks at level 7.', 'amber');
          return prev;
        }
        if (getStationCleanliness(prev.workstationCleanliness, 'rune') <= 0) {
          pushToast('Rune Altar is filthy — scrub it before inscribing!', 'rose');
          return prev;
        }
        const requestedBatch = Math.max(1, Math.min(99, Math.floor(Number(batchCount) || 1)));
        if (!Array.isArray(inputIds) || inputIds.length !== 4) {
          pushToast('Fill all 4 Rune Altar slots with materials from your satchel.', 'rose');
          return prev;
        }

        const sortedInput = sortItemIds(inputIds);
        const formula = RUNE_ALTAR_FORMULAS.find(
          (entry) => sortItemIds(entry.inputs) === sortedInput
        );

        if (!formula) {
          if (!hasInventoryItems(prev.inventory, inputIds, 1)) {
            pushToast('Fill all 4 Rune Altar slots with materials from your satchel.', 'rose');
            return prev;
          }
          const consumed = consumeInventoryItems(prev.inventory, inputIds, 1);
          playSfx('failed-discovery', prev.settings);
          pushToast('No discovery — those 4 reagents did not form a rune.', 'amber');
          return {
            ...prev,
            inventory: consumed,
            workstationCleanliness: adjustCleanliness(
              prev.workstationCleanliness,
              'rune',
              -getCraftGrime(1)
            ),
            lastApothecaryResult: {
              id: Date.now(),
              type: 'no_discovery',
              artType: 'none',
              isNewDiscovery: false,
              stars: 0,
              name: 'No Discovery',
              icon: '✨',
              badge: 'No Match',
              message: "Those 4 reagents didn't match an arcane rune pattern. Try a different combination!",
            },
          };
        }

        const runeOut = formula.output;
        const alreadyDiscovered =
          Boolean(prev.firstDiscoveries?.[runeOut.id]) ||
          Boolean(prev.firstDiscoveries?.[formula.id]) ||
          (prev.discoveredCombinations || []).some((c) => c.formulaId === formula.id);
        const safeBatch = alreadyDiscovered ? requestedBatch : 1;

        if (!hasInventoryItems(prev.inventory, inputIds, safeBatch)) {
          pushToast(
            safeBatch > 1
              ? `Not enough reagents in your satchel for ×${safeBatch} runes.`
              : 'Fill all 4 Rune Altar slots with materials from your satchel.',
            'rose'
          );
          return prev;
        }

        const consumed = consumeInventoryItems(prev.inventory, inputIds, safeBatch);
        const bonusGold = alreadyDiscovered ? 0 : formula.firstDiscoveryGold || 45;
        const bonusRep = alreadyDiscovered ? 4 * safeBatch : formula.firstDiscoveryRep || 12;
        const xpGain = alreadyDiscovered ? 12 * safeBatch : 24;

        const nextInventory = addInventoryItems(
          consumed,
          [{ ...runeOut, type: 'rune', qty: safeBatch }],
          prev.grid
        );
        playSfx('rune-reveal', prev.settings);
        pushToast(
          alreadyDiscovered
            ? `Inscribed +${safeBatch} ${runeOut.name} into Arcane Runes!`
            : `First Rune Inscription! ${runeOut.name} (+${bonusGold}G, +${bonusRep} Rep)`,
          'violet'
        );

        return {
          ...prev,
          player: applyDiscoveryProgression(prev.player, bonusGold, xpGain, bonusRep, !alreadyDiscovered),
          inventory: nextInventory,
          firstDiscoveries: alreadyDiscovered
            ? prev.firstDiscoveries
            : {
                ...(prev.firstDiscoveries || {}),
                [runeOut.id]: { discoveredAt: Date.now(), bonusGold, bonusRep },
              },
          discoveredCombinations: [
            ...prev.discoveredCombinations,
            {
              id: `${formula.id}_${Date.now()}`,
              formulaId: formula.id,
              inputs: [...inputIds],
              output: { type: 'rune', id: runeOut.id, name: runeOut.name, qty: safeBatch },
              createdAt: Date.now(),
            },
          ],
          lastApothecaryResult: {
            id: Date.now(),
            type: 'rune',
            artType: 'rune',
            artId: runeOut.id,
            isNewDiscovery: !alreadyDiscovered,
            batchCount: safeBatch,
            yieldQty: safeBatch,
            stars: 5,
            name: safeBatch > 1 ? `${runeOut.name} ×${safeBatch}` : runeOut.name,
            icon: runeOut.icon,
            badge: formula.fantasyCategory,
            message: `+${safeBatch} added to Arcane Runes! ${formula.effect} (${alreadyDiscovered ? `+${xpGain} XP, +${bonusRep} Rep` : `+${bonusGold}G, +${bonusRep} Rep`})`,
          },
          workstationCleanliness: adjustCleanliness(
            prev.workstationCleanliness,
            'rune',
            -getCraftGrime(safeBatch)
          ),
          stats: { ...prev.stats, syntheses: (prev.stats.syntheses || 0) + safeBatch },
        };
      });
    },
    [pushToast]
  );

  const clearCookResult = useCallback(() => {
    setState((prev) => ({ ...prev, lastCookResult: null }));
  }, []);

  const clearApothecaryResult = useCallback(() => {
    setState((prev) => ({ ...prev, lastApothecaryResult: null }));
  }, []);

  const clearLevelUpNotice = useCallback(() => {
    setState((prev) => ({
      ...prev,
      player: { ...prev.player, levelUpNotice: null },
    }));
  }, []);

  const claimTaskReward = useCallback(
    (tabKey, taskId) => {
      setState((prev) => {
        const list = prev.tasks[tabKey];
        if (!list) return prev;
        const task = list.find((t) => t.id === taskId);
        if (!task || task.claimed || getTaskProgressForState(task, prev) < task.target) return prev;

        playSfx('claim', prev.settings);
        pushToast(
          `Claimed "${task.title}"! +${task.rewardGold}G, +${task.rewardXp} XP, +${task.rewardRep} Rep`,
          'amber'
        );

        return {
          ...prev,
          player: applyProgression(
            prev.player,
            task.rewardGold,
            task.rewardXp,
            task.rewardRep
          ),
          inventory: addInventoryItems(
            prev.inventory,
            (task.rewardItems || []).map((item) => ({ ...item }))
          ),
          tasks: {
            ...prev.tasks,
            [tabKey]: list.map((t) => (t.id === taskId ? { ...t, claimed: true } : t)),
          },
        };
      });
    },
    [pushToast]
  );

  const markMailRead = useCallback((mailId) => {
    setState((prev) => ({
      ...prev,
      mail: prev.mail.map((m) => (m.id === mailId ? { ...m, read: true } : m)),
    }));
  }, []);

  const claimMailGift = useCallback(
    (mailId) => {
      setState((prev) => {
        const letter = prev.mail.find((m) => m.id === mailId);
        if (!letter?.gift || letter.giftClaimed) return prev;
        playSfx('claim', prev.settings);
        pushToast(`Claimed mail gift: ${letter.gift.label}!`, 'amber');
        return {
          ...prev,
          player: applyProgression(prev.player, letter.gift.gold, 10, letter.gift.rep),
          inventory: addInventoryItems(
            prev.inventory,
            (letter.gift.items || []).map((item) => ({ ...item }))
          ),
          mail: prev.mail.map((m) =>
            m.id === mailId ? { ...m, read: true, giftClaimed: true } : m
          ),
        };
      });
    },
    [pushToast]
  );

  const claimMailAttachment = claimMailGift;

  const claimAllMail = useCallback(
    (category = null) => {
      setState((prev) => {
        const matchesCat = (m) => {
          if (!category) return true;
          const cat = m.category || (m.id === 'mail_guild' ? 'system' : 'general');
          return cat === category;
        };
        const claimable = (prev.mail || []).filter(
          (m) => !m.deleted && matchesCat(m) && m.gift && !m.giftClaimed
        );
        if (claimable.length === 0) {
          pushToast('No unclaimed mail gifts right now.', 'amber');
          return prev;
        }
        let nextPlayer = prev.player;
        let nextInventory = prev.inventory;
        let totalGold = 0;
        let totalRep = 0;
        const claimedIds = new Set();

        for (const letter of claimable) {
          claimedIds.add(letter.id);
          totalGold += Number(letter.gift.gold || 0);
          totalRep += Number(letter.gift.rep || 0);
          nextPlayer = applyProgression(nextPlayer, letter.gift.gold || 0, 10, letter.gift.rep || 0);
          nextInventory = addInventoryItems(
            nextInventory,
            (letter.gift.items || []).map((item) => ({ ...item }))
          );
        }

        playSfx('claim', prev.settings);
        pushToast(
          `Claimed ${claimable.length} gift${claimable.length > 1 ? 's' : ''}! +${totalGold}G${totalRep ? ` · +${totalRep} Rep` : ''}`,
          'emerald'
        );

        return {
          ...prev,
          player: nextPlayer,
          inventory: nextInventory,
          mail: prev.mail.map((m) =>
            claimedIds.has(m.id) ? { ...m, read: true, giftClaimed: true } : m
          ),
        };
      });
    },
    [pushToast]
  );

  const deleteMail = useCallback(
    (mailId) => {
      setState((prev) => {
        const letter = (prev.mail || []).find((m) => m.id === mailId && !m.deleted);
        if (!letter) return prev;
        if (letter.gift && !letter.giftClaimed) {
          pushToast('Claim attached gifts before deleting this letter!', 'rose');
          return prev;
        }
        playSfx('pop', prev.settings);
        pushToast('Letter tucked into the paper bin.', 'amber');
        return {
          ...prev,
          mail: prev.mail.map((m) => (m.id === mailId ? { ...m, deleted: true } : m)),
        };
      });
    },
    [pushToast]
  );

  const deleteReadMail = useCallback(
    (category = null) => {
      setState((prev) => {
        const matchesCat = (m) => {
          if (!category) return true;
          const cat = m.category || (m.id === 'mail_guild' ? 'system' : 'general');
          return cat === category;
        };
        const deletable = (prev.mail || []).filter(
          (m) => !m.deleted && matchesCat(m) && m.read && (!m.gift || m.giftClaimed)
        );
        if (deletable.length === 0) {
          pushToast('No read letters without unclaimed gifts to delete.', 'amber');
          return prev;
        }
        const ids = new Set(deletable.map((m) => m.id));
        playSfx('pop', prev.settings);
        pushToast(`Cleared ${deletable.length} read letter${deletable.length > 1 ? 's' : ''}.`, 'amber');
        return {
          ...prev,
          mail: prev.mail.map((m) => (ids.has(m.id) ? { ...m, deleted: true } : m)),
        };
      });
    },
    [pushToast]
  );

  const unlockRecipe = useCallback(
    (recipeId) => {
      setState((prev) => {
        const recipe = prev.recipes.find((r) => r.id === recipeId);
        if (!recipe || recipe.unlocked) return prev;
        const cost = 70;
        if (prev.player.gold < cost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${cost} Gold to learn ${recipe.name}!`, 'rose');
          return prev;
        }
        playSfx('upgrade', prev.settings);
        pushToast(`Learned ${recipe.name}!`, 'violet');
        return {
          ...prev,
          player: {
            ...prev.player,
            gold: prev.player.gold - cost,
          },
          recipes: prev.recipes.map((r) => (r.id === recipeId ? { ...r, unlocked: true } : r)),
        };
      });
    },
    [pushToast]
  );

  const moveIngredientStorage = useCallback(
    (ingredientId, targetStorage) => {
      setState((prev) => {
        const item = (prev.inventory.ingredients || []).find((entry) => entry.id === ingredientId);
        if (!item || item.qty < 1 || item.storage === targetStorage) return prev;
        const capacities = getStorageCapacity(prev.grid);
        const usage = countStorageUsage(prev.inventory);
        const quantity = item.qty;

        if (targetStorage === 'fridge') {
          if (capacities.fridge <= 0) {
            playSfx('error', prev.settings);
            pushToast('Place a Refrigerator in Customize Mode first!', 'rose');
            return prev;
          }
          if (usage.fridge + quantity > capacities.fridge) {
            playSfx('error', prev.settings);
            pushToast(`Refrigerator is full (${usage.fridge}/${capacities.fridge})!`, 'rose');
            return prev;
          }
        } else if (targetStorage === 'basket') {
          if (capacities.basket <= 0) {
            playSfx('error', prev.settings);
            pushToast('Place a Woven Basket in Customize Mode first!', 'rose');
            return prev;
          }
          if (usage.basket + quantity > capacities.basket) {
            playSfx('error', prev.settings);
            pushToast(`Woven Basket is full (${usage.basket}/${capacities.basket})!`, 'rose');
            return prev;
          }
        } else if (targetStorage === 'pantry') {
          if (capacities.pantry <= 0) {
            playSfx('error', prev.settings);
            pushToast('Place a Pantry Crate in Customize Mode first!', 'rose');
            return prev;
          }
          if (usage.pantry + quantity > capacities.pantry) {
            playSfx('error', prev.settings);
            pushToast(`Pantry Crate is full (${usage.pantry}/${capacities.pantry})!`, 'rose');
            return prev;
          }
        }

        const nowTs = Date.now();
        playSfx('pop', prev.settings);
        const label =
          targetStorage === 'fridge'
            ? 'Refrigerator'
            : targetStorage === 'basket'
              ? 'Woven Basket'
              : targetStorage === 'pantry'
                ? 'Pantry Crate'
                : 'Satchel';
        pushToast(`Moved ${item.name} x${quantity} to ${label}`, 'emerald');

        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            ingredients: prev.inventory.ingredients.map((entry) => {
              if (entry.id !== ingredientId) return entry;
              const nextExpiresAt =
                targetStorage === 'fridge'
                  ? null
                  : entry.requiresCold
                    ? entry.expiresAt || nowTs + SPOIL_DURATION_MS
                    : null;
              return {
                ...entry,
                storage: targetStorage,
                freshness: targetStorage === 'fridge' ? 100 : entry.freshness ?? 100,
                expiresAt: nextExpiresAt,
              };
            }),
          },
        };
      });
    },
    [pushToast]
  );

  const compostSpoiledFood = useCallback(() => {
    setState((prev) => {
      const spoiledList = prev.inventory.spoiled || [];
      const freedCount = spoiledList.reduce((sum, item) => sum + (item.qty || 0), 0);
      if (freedCount <= 0) return prev;
      const addedPts = freedCount * 35;
      playSfx('sparkle', prev.settings);
      pushToast(
        `Composted ${freedCount} spoiled items (+${addedPts} Compost Points)!`,
        'emerald'
      );
      return {
        ...prev,
        compostPoints: (prev.compostPoints || 0) + addedPts,
        inventory: {
          ...prev.inventory,
          spoiled: [],
        },
      };
    });
  }, [pushToast]);

  const discardIngredient = useCallback(
    (itemId, { isSpoiled = false, quantity = 1 } = {}) => {
      setState((prev) => {
        if (isSpoiled) {
          const target = (prev.inventory?.spoiled || []).find((entry) => entry.id === itemId);
          if (!target) return prev;
          const currentQty = Math.max(1, Number(target.qty) || 1);
          const removeQty =
            quantity === 'all'
              ? currentQty
              : Math.min(currentQty, Math.max(1, Math.floor(Number(quantity) || 1)));
          const remaining = Math.max(0, currentQty - removeQty);
          playSfx('pop', prev.settings);
          pushToast(`Threw away ${removeQty}× ${target.name}.`, 'amber');
          return {
            ...prev,
            inventory: {
              ...prev.inventory,
              spoiled: remaining === 0
                ? (prev.inventory.spoiled || []).filter((entry) => entry.id !== itemId)
                : (prev.inventory.spoiled || []).map((entry) =>
                    entry.id === itemId ? { ...entry, qty: remaining } : entry
                  ),
            },
          };
        }

        const target = (prev.inventory?.ingredients || []).find((entry) => entry.id === itemId);
        if (!target || (target.qty || 0) <= 0) {
          playSfx('error', prev.settings);
          pushToast('No stock left to throw away!', 'rose');
          return prev;
        }

        const removeQty =
          quantity === 'all'
            ? target.qty
            : Math.min(target.qty, Math.max(1, Math.floor(Number(quantity) || 1)));
        const remaining = Math.max(0, target.qty - removeQty);

        playSfx('pop', prev.settings);
        pushToast(`Threw away ${removeQty}× ${target.name}.`, 'amber');

        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            ingredients: (prev.inventory.ingredients || []).map((entry) =>
              entry.id === itemId
                ? {
                    ...entry,
                    qty: remaining,
                    freshness: remaining === 0 ? 100 : entry.freshness,
                    expiresAt: remaining === 0 ? null : entry.expiresAt,
                  }
                : entry
            ),
          },
        };
      });
    },
    [pushToast]
  );

  const restockIngredient = useCallback(
    (ingId) => {
      setState((prev) => {
        const cost = 18;
        if (prev.player.gold < cost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${cost} Gold for a pantry crate!`, 'rose');
          return prev;
        }
        const cat = INGREDIENT_CATALOG[ingId];
        const reward = { type: 'ingredient', id: ingId, ...(cat || {}), qty: 3 };
        if (!hasStorageSpaceForRewards(prev.inventory, prev.grid, [reward], prev.ignoreInventoryLimit)) {
          const cap = getStorageCapacity(prev.grid);
          const usage = countStorageUsage(prev.inventory);
          playSfx('error', prev.settings);
          pushToast(
            `Storage full (${usage.totalUsed}/${cap.total})! Place storage or compost spoiled food.`,
            'rose'
          );
          return prev;
        }
        const nextInventory = addInventoryItems(prev.inventory, [reward], prev.grid);
        playSfx('pop', prev.settings);
        pushToast('Restocked +3 ingredients from Market Caravan!', 'emerald');
        return {
          ...prev,
          player: {
            ...prev.player,
            gold: prev.player.gold - cost,
          },
          inventory: nextInventory,
        };
      });
    },
    [pushToast]
  );

  const setGardenPref = useCallback((partial) => {
    setState((prev) => ({
      ...prev,
      ...partial,
    }));
  }, []);

  const performGardenSweep = useCallback(
    (action, tiles = [], options = {}) => {
      if (!Array.isArray(tiles) || tiles.length === 0) return;
      const nowTs = Date.now();
      const userId = options.userId || 1;
      const seedIdOption = options.seedId || null;
      const fertTypeOption = options.fertilizerType || null;
      const tutorialFastGrow = Boolean(options.tutorialFastGrow);

      setState((prev) => {
        const syncedTiles = syncLocalGardenOvergrowth(prev.gardenTiles || {}, nowTs);
        let nextTiles = { ...syncedTiles };
        let nextInventory = prev.inventory;
        let nextStats = { ...prev.stats };
        let nextPlayer = prev.player;
        let affected = 0;
        const syncCoords = [];
        const activeTotem = prev.activeTotemRune;

        const seedCatalogMap = {
          ...EXTRA_SEEDS_CATALOG,
          ...Object.fromEntries((prev.inventory?.seeds || []).map((s) => [s.id, s])),
        };

        for (const coord of tiles.slice(0, 9)) {
          const r = Number(coord.row);
          const c = Number(coord.col);
          if (r < 0 || r >= GARDEN_GRID_SIZE || c < 0 || c >= GARDEN_GRID_SIZE) continue;
          const key = `${r},${c}`;
          const existing = nextTiles[key] || {
            row: r,
            col: c,
            soilState: 'grassland',
            grassVariant: getDeterministicGrassVariant(userId, r, c),
            seedId: null,
            isWatered: false,
            fertilizerType: null,
            plantedAt: null,
            harvestAt: null,
            untendedSince: null,
          };

          if (action === 'mow' && existing.soilState === 'grassland') {
            const clipQty = 1 + Math.floor(Math.random() * 2);
            const rewards = [
              {
                type: 'ingredient',
                id: 'grass_clippings',
                ...INGREDIENT_CATALOG.grass_clippings,
                qty: clipQty,
              },
            ];
            if (Math.random() < 0.15) {
              const starterSeeds = ['seed_honeyberry', 'seed_wheat', 'seed_mint'];
              const dropId = starterSeeds[Math.floor(Math.random() * starterSeeds.length)];
              const dropMeta = seedCatalogMap[dropId];
              if (dropMeta) rewards.push({ type: 'seed', ...dropMeta, qty: 1 });
            }
            nextInventory = addInventoryItems(nextInventory, rewards, prev.grid);
            nextTiles[key] = {
              ...existing,
              soilState: 'pebbly_soil',
              untendedSince: nowTs,
            };
            affected++;
            syncCoords.push({ row: r, col: c });
          } else if (action === 'clear_pebbles' && existing.soilState === 'pebbly_soil') {
            const pebQty = 1 + Math.floor(Math.random() * 2);
            nextInventory = addInventoryItems(
              nextInventory,
              [
                {
                  type: 'ingredient',
                  id: 'mossy_pebble',
                  ...INGREDIENT_CATALOG.mossy_pebble,
                  qty: pebQty,
                },
              ],
              prev.grid
            );
            nextTiles[key] = {
              ...existing,
              soilState: 'raw_soil',
              untendedSince: nowTs,
            };
            affected++;
            syncCoords.push({ row: r, col: c });
          } else if (action === 'till' && existing.soilState === 'raw_soil') {
            nextTiles[key] = {
              ...existing,
              soilState: 'tilled_soil',
              untendedSince: nowTs,
            };
            affected++;
            syncCoords.push({ row: r, col: c });
          } else if (action === 'plant' && existing.soilState === 'tilled_soil') {
            const sId = seedIdOption || prev.gardenSelectedSeedId;
            const seedEntry = (nextInventory.seeds || []).find((s) => s.id === sId);
            const seedMeta = seedEntry || seedCatalogMap[sId];
            if (!seedEntry || (seedEntry.qty || 0) < 1 || !seedMeta) continue;
            nextInventory = {
              ...nextInventory,
              seeds: nextInventory.seeds.map((s) => (s.id === sId ? { ...s, qty: s.qty - 1 } : s)),
            };
            const inTotem =
              Boolean(activeTotem) &&
              Math.abs(r - GARDEN_TOTEM_ROW) <= 1 &&
              Math.abs(c - GARDEN_TOTEM_COL) <= 1;
            const isTutorialFastPlot = tutorialFastGrow && r === 10 && c === 9;
            const growSec = isTutorialFastPlot && inTotem
              ? 2
              : Math.max(
                  10,
                  Math.round((seedMeta.growSeconds || 30) * (inTotem ? 0.85 : 1))
                );
            nextTiles[key] = {
              ...existing,
              soilState: 'planted',
              seedId: sId,
              isWatered: inTotem,
              fertilizerType: null,
              plantedAt: nowTs,
              harvestAt: nowTs + growSec * 1000,
              untendedSince: null,
            };
            affected++;
            syncCoords.push({ row: r, col: c });
          } else if (
            action === 'water' &&
            existing.soilState === 'planted' &&
            !existing.isWatered &&
            existing.harvestAt
          ) {
            const isTutorialFastPlot = tutorialFastGrow && r === 10 && c === 9;
            const rem = Math.max(0, existing.harvestAt - nowTs);
            nextTiles[key] = {
              ...existing,
              isWatered: true,
              harvestAt: isTutorialFastPlot ? nowTs + 2000 : nowTs + Math.floor(rem * 0.75),
            };
            affected++;
            syncCoords.push({ row: r, col: c });
          } else if (
            action === 'fertilize' &&
            existing.soilState === 'planted' &&
            !existing.fertilizerType &&
            existing.plantedAt &&
            existing.harvestAt
          ) {
            const fertType = fertTypeOption || 'rich_loam';
            const fertItemId =
              fertType === 'star_dust' ? 'star_dust_fertilizer' : 'rich_loam_fertilizer';
            const fertEntry = (nextInventory.ingredients || []).find((i) => i.id === fertItemId);
            const span = Math.max(1, existing.harvestAt - existing.plantedAt);
            const elapsedPct = (nowTs - existing.plantedAt) / span;
            if (!fertEntry || (fertEntry.qty || 0) < 1 || elapsedPct > 0.85) continue;
            nextInventory = {
              ...nextInventory,
              ingredients: nextInventory.ingredients.map((i) =>
                i.id === fertItemId ? { ...i, qty: i.qty - 1 } : i
              ),
            };
            nextTiles[key] = {
              ...existing,
              fertilizerType: fertType,
            };
            affected++;
            syncCoords.push({ row: r, col: c });
          } else if (
            action === 'harvest' &&
            existing.soilState === 'planted' &&
            existing.harvestAt &&
            existing.harvestAt <= nowTs
          ) {
            const seedMeta = seedCatalogMap[existing.seedId];
            if (seedMeta) {
              const crop = HARVEST_CROPS[seedMeta.ingredientId] || INGREDIENT_CATALOG[seedMeta.ingredientId];
              let qty = 2 + Math.floor(Math.random() * 3);
              if (existing.fertilizerType === 'rich_loam') qty = Math.ceil(qty * 1.5);
              else if (existing.fertilizerType === 'star_dust') qty *= 2;
              const rewards = [{ type: 'ingredient', ...(crop || {}), id: seedMeta.ingredientId, qty }];
              const runeChance = 0.2 + (existing.fertilizerType === 'star_dust' ? 0.15 : 0);
              if (Math.random() < runeChance) {
                const vRune = (nextInventory.runes || []).find((rn) => rn.id === 'rune_verdant');
                if (vRune) rewards.push({ type: 'rune', ...vRune, qty: 1 });
              }
              nextInventory = addInventoryItems(nextInventory, rewards, prev.grid);
              nextStats.gardenHarvests = (nextStats.gardenHarvests || 0) + 1;
              nextPlayer = applyProgression(nextPlayer, 0, 8, 2);
            }
            nextTiles[key] = {
              ...existing,
              soilState: 'raw_soil',
              seedId: null,
              isWatered: false,
              fertilizerType: null,
              plantedAt: null,
              harvestAt: null,
              untendedSince: nowTs,
            };
            affected++;
            syncCoords.push({ row: r, col: c });
          }
        }

        if (affected === 0) return prev;

        if (action === 'till') {
          playSfx('till-land', prev.settings);
        } else if (action === 'water' || action === 'fertilize') {
          playSfx('water-fertilizer', prev.settings);
        } else {
          playSfx(action === 'harvest' ? 'collect' : 'pop', prev.settings);
        }
        if (action === 'harvest') {
          pushToast(`Harvested ${affected} ripe crop${affected > 1 ? 's' : ''}!`, 'emerald');
        }

        return {
          ...prev,
          player: nextPlayer,
          gardenTiles: nextTiles,
          inventory: nextInventory,
          stats: nextStats,
        };
      });
    },
    [pushToast]
  );

  const harvestAllRipeGarden = useCallback(() => {
    const nowTs = Date.now();
    const ripe = Object.values(state.gardenTiles || {})
      .filter((t) => t?.soilState === 'planted' && t.harvestAt && t.harvestAt <= nowTs)
      .map((t) => ({ row: t.row, col: t.col }));
    if (ripe.length === 0) {
      pushToast('No ripe crops ready to harvest yet!', 'amber');
      return;
    }
    for (let i = 0; i < ripe.length; i += 9) {
      performGardenSweep('harvest', ripe.slice(i, i + 9));
    }
  }, [performGardenSweep, pushToast, state.gardenTiles]);

  const craftCompost = useCallback(
    (convertBatch = true, clippingsLimit = null) => {
      setState((prev) => {
        const spoiledList = prev.inventory.spoiled || [];
        const spoiledCount = spoiledList.reduce((sum, item) => sum + (item.qty || 0), 0);
        const clipItem = (prev.inventory.ingredients || []).find((i) => i.id === 'grass_clippings');
        const haveClips = clipItem?.qty || 0;
        const clippingsUsed =
          clippingsLimit === null ? haveClips : Math.min(haveClips, Math.max(0, clippingsLimit));

        let nextPts = (prev.compostPoints || 0) + spoiledCount * 35 + clippingsUsed * 20;
        let nextInventory = {
          ...prev.inventory,
          spoiled: spoiledCount > 0 ? [] : prev.inventory.spoiled,
          ingredients: prev.inventory.ingredients.map((i) =>
            i.id === 'grass_clippings' ? { ...i, qty: Math.max(0, (i.qty || 0) - clippingsUsed) } : i
          ),
        };

        let crafted = 0;
        if (convertBatch && nextPts >= 100) {
          crafted = Math.floor(nextPts / 100);
          nextPts %= 100;
          nextInventory = addInventoryItems(
            nextInventory,
            [
              {
                type: 'ingredient',
                id: 'rich_loam_fertilizer',
                ...INGREDIENT_CATALOG.rich_loam_fertilizer,
                qty: crafted,
              },
            ],
            prev.grid
          );
        }

        if (spoiledCount === 0 && clippingsUsed === 0 && crafted === 0) {
          pushToast('Add spoiled items or Grass Clippings (or collect 100+ Compost Pts) first!', 'amber');
          return prev;
        }

        playSfx('upgrade', prev.settings);
        pushToast(
          crafted > 0
            ? `Composted into +${crafted} Rich Loam Fertilizer! (${nextPts}/100 pts left)`
            : `Fed Compost Bin! (${nextPts}/100 pts toward Rich Loam Fertilizer)`,
          'emerald'
        );

        return {
          ...prev,
          compostPoints: nextPts,
          inventory: nextInventory,
        };
      });
    },
    [pushToast]
  );

  const upgradeGardenTool = useCallback(
    (toolKey) => {
      setState((prev) => {
        const tiers = prev.gardenToolTiers || { scythe: 1, rake: 1, hoe: 1, watering_can: 1 };
        const curr = tiers[toolKey] || 1;
        if (curr >= 3) return prev;
        const nextTierMeta = TOOL_UPGRADE_TIERS.find((t) => t.tier === curr + 1);
        const cost = nextTierMeta?.cost || 120;
        if (prev.player.gold < cost) {
          playSfx('error', prev.settings);
          pushToast(`Need ${cost} Gold to upgrade tool!`, 'rose');
          return prev;
        }
        playSfx('upgrade', prev.settings);
        pushToast(
          `Upgraded ${toolKey.replace('_', ' ')} to ${nextTierMeta?.name} (${nextTierMeta?.footprint})!`,
          'emerald'
        );
        return {
          ...prev,
          player: { ...prev.player, gold: prev.player.gold - cost },
          gardenToolTiers: { ...tiers, [toolKey]: curr + 1 },
        };
      });
    },
    [pushToast]
  );

  const socketTotemRune = useCallback(
    (runeId) => {
      const nowTs = Date.now();
      setState((prev) => {
        if (!runeId) {
          return { ...prev, activeTotemRune: null };
        }
        const runeEntry = (prev.inventory.runes || []).find((r) => r.id === runeId);
        if (!runeEntry || (runeEntry.qty || 0) < 1) {
          pushToast('You need at least 1 matching Rune in your satchel.', 'rose');
          return prev;
        }
        const nextTiles = { ...(prev.gardenTiles || {}) };
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const k = `${GARDEN_TOTEM_ROW + dr},${GARDEN_TOTEM_COL + dc}`;
            const t = nextTiles[k];
            if (t?.soilState === 'planted' && !t.isWatered && t.harvestAt) {
              const rem = Math.max(0, t.harvestAt - nowTs);
              nextTiles[k] = {
                ...t,
                isWatered: true,
                harvestAt: nowTs + Math.floor(rem * 0.85),
              };
            }
          }
        }
        playSfx('central-rune-totem', prev.settings);
        pushToast(`Socketed ${runeEntry.name} at Central 3×3 Irrigation Totem!`, 'violet');
        return {
          ...prev,
          activeTotemRune: runeId,
          gardenTiles: nextTiles,
          inventory: {
            ...prev.inventory,
            runes: prev.inventory.runes.map((r) => (r.id === runeId ? { ...r, qty: r.qty - 1 } : r)),
          },
        };
      });
    },
    [pushToast]
  );

  const setActiveMode = useCallback((mode) => {
    const normalized = normalizeActiveMode(mode);
    setState((prev) => {
      if (normalized === 'Cauldron' && prev.player.level < 3 && !prev.devUnlocksActive) {
        pushToast('Cauldron unlocks at level 3.', 'amber');
        return prev;
      }
      if (normalized !== prev.activeMode) playSfx('game-mode-switch', prev.settings);
      return {
        ...prev,
        activeMode: normalized,
        kitchenSubView: normalized === 'Bake' ? 'bake' : prev.kitchenSubView || 'bake',
        alchemySubView: normalized === 'Cauldron' ? 'cauldron' : prev.alchemySubView || 'cauldron',
        workspaceStation:
          normalized === 'Bake' ? 'bake' : normalized === 'Cauldron' ? 'cauldron' : prev.workspaceStation,
        customizeOpen: normalized === 'Cafe' ? prev.customizeOpen : false,
      };
    });
  }, [pushToast]);

  const setKitchenSubView = useCallback((subView) => {
    setState((prev) => {
      if (subView === 'cook' && prev.player.level < 5 && !prev.devUnlocksActive) {
        pushToast('Cook station unlocks at level 5.', 'amber');
        return prev;
      }
      playSfx('game-mode-switch', prev.settings);
      return {
        ...prev,
        activeMode: 'Bake',
        kitchenSubView: subView === 'cook' ? 'cook' : 'bake',
        workspaceStation: subView === 'cook' ? 'cook' : 'bake',
      };
    });
  }, [pushToast]);

  const setAlchemySubView = useCallback((subView) => {
    setState((prev) => {
      if (subView === 'runes' && prev.player.level < 7 && !prev.devUnlocksActive) {
        pushToast('Rune Altar unlocks at level 7.', 'amber');
        return prev;
      }
      if (subView === 'cauldron' && prev.player.level < 3 && !prev.devUnlocksActive) {
        pushToast('Cauldron unlocks at level 3.', 'amber');
        return prev;
      }
      playSfx('game-mode-switch', prev.settings);
      return {
        ...prev,
        activeMode: 'Cauldron',
        alchemySubView: subView === 'runes' ? 'runes' : 'cauldron',
        workspaceStation: subView === 'runes' ? 'rune' : 'cauldron',
      };
    });
  }, [pushToast]);

  /**
   * Unified Workspace rail: hot-swaps Bake | Cook | Brew | Rune inside the same
   * viewport (no scene transition). Keeps the legacy activeMode/subView fields in
   * sync so tutorials, hotkeys and saves keep working.
   */
  const setWorkspaceStation = useCallback((stationId) => {
    const id = normalizeStationId(stationId) || 'bake';
    setState((prev) => {
      const unlockLevel = WORKSPACE_UNLOCK_LEVELS[id] || 1;
      if (prev.player.level < unlockLevel && !prev.devUnlocksActive) {
        pushToast(`${WORKSTATION_LABELS[id]} unlocks at level ${unlockLevel}.`, 'amber');
        return prev;
      }
      const isKitchen = id === 'bake' || id === 'cook';
      const nextMode = isKitchen ? 'Bake' : 'Cauldron';
      const nextKitchen = isKitchen ? id : prev.kitchenSubView || 'bake';
      const nextAlchemy = isKitchen ? prev.alchemySubView || 'cauldron' : id === 'rune' ? 'runes' : 'cauldron';
      if (
        prev.activeMode === nextMode &&
        prev.kitchenSubView === nextKitchen &&
        prev.alchemySubView === nextAlchemy &&
        prev.workspaceStation === id
      ) {
        return prev;
      }
      playSfx('game-mode-switch', prev.settings);
      return {
        ...prev,
        activeMode: nextMode,
        kitchenSubView: nextKitchen,
        alchemySubView: nextAlchemy,
        workspaceStation: id,
        customizeOpen: false,
      };
    });
  }, [pushToast]);

  /** Builds grime on a workstation after it is operated. */
  const soilWorkstation = useCallback((stationId, amount) => {
    const id = normalizeStationId(stationId);
    const delta = Math.max(0, Number(amount) || 0);
    if (!id || delta <= 0) return;
    setState((prev) => ({
      ...prev,
      workstationCleanliness: adjustCleanliness(prev.workstationCleanliness, id, -delta),
    }));
  }, []);

  /** Player scrub action (Workspace meter button or café appliance modal). */
  const scrubWorkstation = useCallback((stationId, amount = PLAYER_SCRUB_AMOUNT) => {
    const id = normalizeStationId(stationId);
    if (!id) return;
    setState((prev) => {
      const current = getStationCleanliness(prev.workstationCleanliness, id);
      if (current >= 100) return prev;
      playSfx('pop', prev.settings);
      return {
        ...prev,
        workstationCleanliness: adjustCleanliness(
          prev.workstationCleanliness,
          id,
          Math.max(1, Number(amount) || PLAYER_SCRUB_AMOUNT)
        ),
      };
    });
  }, []);

  /** Manual player table wipe fallback when a table is dirty. */
  const cleanDirtyTable = useCallback((row, col) => {
    if (!Number.isInteger(row) || !Number.isInteger(col)) return;
    setState((prev) => {
      const cell = prev.grid?.[row]?.[col];
      if (!cell || cell.objectType !== 'table' || !cell.isDirty) return prev;
      playSfx('clean-sweep', prev.settings);
      const nextGrid = prev.grid.map((rCells, rIdx) =>
        rIdx === row
          ? rCells.map((cCell, cIdx) => (cIdx === col ? { ...cCell, isDirty: false } : cCell))
          : rCells
      );
      return {
        ...prev,
        grid: nextGrid,
        player: applyProgression(prev.player, 8, 4, 2),
        stats: { ...prev.stats, sparklesCleaned: (prev.stats.sparklesCleaned || 0) + 1 },
        floatingPopups: [
          ...(prev.floatingPopups || []).slice(-7),
          {
            id: `pop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            row,
            col,
            text: 'Table Wiped! +8G +2 Rep',
            tone: 'emerald',
            expiresAt: Date.now() + 2200,
          },
        ],
      };
    });
  }, []);

  const toggleWallCutaway = useCallback(() => {
    setState((prev) => {
      playSfx('pop', prev.settings);
      return { ...prev, wallCutaway: !prev.wallCutaway };
    });
  }, []);

  const toggleCustomize = useCallback((explicitOpen) => {
    setState((prev) => {
      playSfx('pop', prev.settings);
      const next = typeof explicitOpen === 'boolean' ? explicitOpen : !prev.customizeOpen;
      return { ...prev, customizeOpen: next };
    });
  }, []);

  const setSelectedTool = useCallback((partial) => {
    setState((prev) => ({
      ...prev,
      selectedTool: {
        ...prev.selectedTool,
        ...partial,
      },
    }));
  }, []);

  const rotateBrushFacing = useCallback(() => {
    setState((prev) => {
      const selectedStashItem =
        prev.selectedTool.tab === 'stash'
          ? prev.stash?.find((item) => item.stashId === prev.selectedTool.stashId)
          : null;
      const isChair =
        prev.selectedTool.tab === 'stash'
          ? selectedStashItem?.objectType === 'chair'
          : prev.selectedTool.baseType === 'chair' || prev.selectedTool.tab === 'chairs';
      const facingOrder = isChair ? CHAIR_FACING_ORDER : FACING_ORDER;
      const idx = facingOrder.indexOf(prev.selectedTool.facing);
      const nextFacing = facingOrder[(idx + 1) % facingOrder.length];
      playSfx('rotate', prev.settings);
      return {
        ...prev,
        selectedTool: {
          ...prev.selectedTool,
          facing: nextFacing,
        },
      };
    });
  }, []);

  const updateSettings = useCallback((partial) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const setDevLevel = useCallback(async (targetLevel) => {
    if (!import.meta.env.DEV || !canUseDevTools) throw new Error('Developer cheats require an admin or developer account in development mode.');
    if (!Number.isInteger(targetLevel) || targetLevel < state.player.level || targetLevel > 100) {
      throw new Error('Choose a whole level between your current level and 100.');
    }
    if (targetLevel > state.player.level) await devCheatRpc('add_level', targetLevel - state.player.level);
    setState((prev) => {
      if (targetLevel === prev.player.level) return prev;
      let totalXp = 0;
      let level = prev.player.level;
      let xp = prev.player.xp;
      let xpToNext = prev.player.xpToNext;
      while (level < targetLevel) {
        totalXp += Math.max(0, xpToNext - xp);
        level += 1;
        xp = 0;
        xpToNext = Math.round(xpToNext * 1.35);
      }
      const player = applyProgression(prev.player, 0, totalXp, 0);
      pushToast(`Developer level set to ${targetLevel}.`, 'violet');
      return { ...prev, player };
    });
  }, [canUseDevTools, pushToast, state.player.level]);

  const setDevIgnoreInventoryLimit = useCallback((enabled) => {
    if (!import.meta.env.DEV || !canUseDevTools) throw new Error('Developer cheats require an admin or developer account in development mode.');
    const ignoreInventoryLimit = Boolean(enabled);
    setState((prev) => ({ ...prev, ignoreInventoryLimit }));
    pushToast(
      `Inventory limit ${ignoreInventoryLimit ? 'ignored' : 'restored'}.`,
      ignoreInventoryLimit ? 'violet' : 'amber'
    );
  }, [canUseDevTools, pushToast]);

  const setDevGold = useCallback(async (gold) => {
    if (!import.meta.env.DEV || !canUseDevTools) {
      throw new Error('Developer cheats require an admin or developer account in development mode.');
    }
    if (!Number.isSafeInteger(gold) || gold < 0 || gold > 1_000_000_000) {
      throw new Error('Gold must be a whole number between 0 and 1,000,000,000.');
    }

    try {
      await devSetGoldRpc(gold);
      const nextState = {
        ...state,
        player: { ...state.player, gold },
      };
      const persistentState = getPersistentGameState(nextState);
      setState(nextState);
      lastPersistedStateRef.current = JSON.stringify(persistentState);
      pushToast(`Gold set to ${gold.toLocaleString()}.`, 'amber');
    } catch (error) {
      lastPersistedStateRef.current = '';
      pushToast(error.message || 'Could not update gold.', 'rose');
      throw error;
    }
  }, [canUseDevTools, pushToast, state]);

  const runDevCheat = useCallback(async (action, amount = 1) => {
    if (!import.meta.env.DEV || !canUseDevTools) throw new Error('Developer cheats require an admin or developer account in development mode.');
    const result = await devCheatRpc(action, amount);
    setState((prev) => ({
      ...prev,
      player: {
        ...prev.player,
        ...(result.level ? { level: Number(result.level), xp: 0 } : {}),
        ...(result.gold !== undefined ? { gold: Number(result.gold) } : {}),
        ...(result.platinum_coins !== undefined ? { platinumCoins: Number(result.platinum_coins) } : {}),
      },
      ...(result.unlocked_themes ? { unlockedThemes: result.unlocked_themes } : {}),
      ...(result.dev_unlocks_active !== undefined
        ? { devUnlocksActive: isAdmin || Number(result.dev_unlocks_active) === 1 }
        : {}),
    }));
    pushToast(`Developer action applied: ${action.replaceAll('_', ' ')}.`, 'violet');
    return result;
  }, [canUseDevTools, isAdmin, pushToast]);

  const resetDemoState = useCallback(() => {
    const fresh = createInitialGameState();
    setState(isAdmin ? applyDemoUnlocks(fresh) : fresh);
    setLastPlacedKey(null);
    pushToast('Demo café reset to fresh starter state!', 'amber');
  }, [isAdmin, pushToast]);

  const getTaskProgress = useCallback(
    (task) => {
      switch (task.metric) {
        case 'activeSeats':
          return seating.activeSeats;
        case 'dishesServed':
          return state.stats.dishesServed;
        case 'appliancesUpgraded':
          return state.stats.appliancesUpgraded;
        case 'sparklesCleaned':
          return state.stats.sparklesCleaned;
        case 'jobsStarted':
          return state.stats.jobsStarted;
        case 'gardenHarvests':
          return state.stats.gardenHarvests || 0;
        case 'recipesDiscovered':
          return state.stats.recipesDiscovered || 0;
        case 'wildForages':
          return state.stats.wildForages || 0;
        case 'syntheses':
          return state.stats.syntheses || 0;
        case 'reputation':
          return state.player.reputation;
        case 'level':
          return state.player.level;
        default:
          return 0;
      }
    },
    [seating.activeSeats, state.stats, state.player.reputation, state.player.level]
  );

  const claimBoardBonus = useCallback(async (setId, taskIds) => {
    if ((state.taskBoardBonuses || []).includes(setId)) return;
    const candidates = Object.values(state.tasks || {}).flat();
    const tasks = taskIds.map((id) => candidates.find((task) => task.id === id)).filter(Boolean);
    if (tasks.length !== 3 || tasks.some((task) => getTaskProgress(task) < task.target)) return;
    const wallet = await claimBoardBonusRpc(setId);
    setState((prev) => ({ ...prev, player: { ...prev.player, gold: Number(wallet.gold), platinumCoins: Number(wallet.platinum_coins) }, taskBoardBonuses: [...(prev.taskBoardBonuses || []), setId] }));
    pushToast('Board bonus claimed: +250 Gold and +5 Platinum!', 'emerald');
  }, [getTaskProgress, pushToast, state]);

  const storageInfo = useMemo(
    () => ({
      capacities: getStorageCapacity(state.grid),
      usage: countStorageUsage(state.inventory),
    }),
    [state.grid, state.inventory]
  );

  const spatialBonuses = useMemo(() => getCafeSpatialBonuses(state), [state]);

  const applyTutorialBonus = useCallback((serverGold, bonusGold = 150) => {
    setState((prev) => {
      const nextGold =
        typeof serverGold === 'number' && Number.isFinite(serverGold)
          ? Math.max(serverGold, (prev.player?.gold || 0) + bonusGold)
          : (prev.player?.gold || 0) + bonusGold;
      return {
        ...prev,
        player: {
          ...prev.player,
          gold: nextGold,
        },
      };
    });
  }, []);

  const prepareTutorialGardenPlot = useCallback(() => {
    setState((prev) => {
      const key = '10,9';
      const existing = prev.gardenTiles?.[key];
      const needsTill = !existing || ['grassland', 'pebbly_soil', 'raw_soil'].includes(existing.soilState);
      const seeds = prev.inventory?.seeds || [];
      const honeySeed = seeds.find((s) => s.id === 'seed_honeyberry');
      const needsSeed = !honeySeed || (honeySeed.qty || 0) < 1;

      if (!needsTill && !needsSeed) return prev;

      const nextTiles = needsTill
        ? {
            ...(prev.gardenTiles || {}),
            [key]: {
              row: 10,
              col: 9,
              soilState: 'tilled_soil',
              grassVariant: existing?.grassVariant ?? 0,
              seedId: null,
              isWatered: false,
              fertilizerType: null,
              plantedAt: null,
              harvestAt: null,
              untendedSince: Date.now(),
            },
          }
        : prev.gardenTiles;

      const nextSeeds = needsSeed
        ? honeySeed
          ? seeds.map((s) => (s.id === 'seed_honeyberry' ? { ...s, qty: Math.max(2, s.qty || 0) } : s))
          : [
              ...seeds,
              {
                id: 'seed_honeyberry',
                name: 'Honeyberry Sprout',
                icon: '🌱',
                qty: 2,
                note: 'A sweet, hardy berry for the garden.',
                ingredientId: 'honeyberry',
                growSeconds: 30,
              },
            ]
        : seeds;

      return {
        ...prev,
        gardenTiles: nextTiles,
        gardenSelectedSeedId: prev.gardenSelectedSeedId || 'seed_honeyberry',
        inventory: {
          ...prev.inventory,
          seeds: nextSeeds,
        },
      };
    });
  }, []);

  const value = {
    state,
    now,
    toast,
    activeDialogue,
    lastPlacedKey,
    seating,
    bonuses,
    spatialBonuses,
    storageInfo,
    pushToast,
    openDialogue,
    closeDialogue,
    saveGameState,
    placeTileObject,
    placeStashedItem,
    moveTileObject,
    removeTileObject,
    rotateObject,
    setFloorSwatch,
    restoreCafeLayout,
    applyCafeTheme,
    buyTheme,
    setWallSwatch,
    setEntranceMarker,
    setExitMarker,
    upgradeAppliance,
    startApplianceJob,
    collectApplianceBatch,
    collectApplianceJob,
    processCustomerPurchase,
    checkoutCustomer,
    equipPet,
    upgradeStaff,
    upgradeStaffMember,
    assignStaffSlot,
    toggleStaffRest,
    recoverStaffStamina,
    collectStaffTips,
    unlockBonusStaffSlot,
    toggleCafeOpen,
    buyMarketItem,
    refreshMarket,
    instantRestockMarketSlot,
    unlockMarketSlot,
    cleanSparkle,
    plantSeed,
    tendPlot,
    harvestPlot,
    forageWildThicket,
    experimentCook,
    synthesizeApothecary,
    inscribeRune,
    clearCookResult,
    clearApothecaryResult,
    claimTaskReward,
    claimBoardBonus,
    markMailRead,
    claimMailGift,
    claimMailAttachment,
    claimAllMail,
    deleteMail,
    deleteReadMail,
    unlockRecipe,
    moveIngredientStorage,
    compostSpoiledFood,
    discardIngredient,
    restockIngredient,
    setActiveMode,
    setWorkspaceStation,
    soilWorkstation,
    scrubWorkstation,
    cleanDirtyTable,
    setKitchenSubView,
    setAlchemySubView,
    performGardenSweep,
    harvestAllRipeGarden,
    craftCompost,
    upgradeGardenTool,
    socketTotemRune,
    setGardenPref,
    toggleWallCutaway,
    toggleCustomize,
    setSelectedTool,
    rotateBrushFacing,
    updateSettings,
    isAdmin,
    hasDevAccess: canUseDevTools,
    ...(canUseDevTools ? { setDevGold } : {}),
    ...(canUseDevTools ? { runDevCheat } : {}),
    ...(canUseDevTools ? { setDevLevel, setDevIgnoreInventoryLimit } : {}),
    clearLevelUpNotice,
    resetDemoState,
    getTaskProgress,
    applyTutorialBonus,
    prepareTutorialGardenPlot,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
