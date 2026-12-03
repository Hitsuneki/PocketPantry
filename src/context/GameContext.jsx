import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APPLIANCE_TYPES,
  CUSTOMER_CRITTERS,
  FACING_ORDER,
  GRID_SIZE,
  MARKET_TOP_CATALOG,
  PLACEABLE_CATALOG,
  createApplianceState,
  createInitialGameState,
  createInitialGardenPlots,
  createInitialMarketState,
  createInitialStash,
  getApplianceUpgradeCost,
  getStaffUpgradeCost,
} from '../data/seedData';

import { APOTHECARY_FORMULAS, WILD_RUNE } from '../data/apothecary';
import { INGREDIENT_CATALOG, SPOIL_DURATION_MS, STORAGE_CONTAINERS } from '../data/catalog';
import { FLOOR_SWATCHES, THEMED_PLACEABLE_ITEMS, WALL_SWATCHES } from '../data/cafeCustomizationCatalog';
import { COOK_RECIPES, sortItemIds } from '../data/recipes';
import { evaluateCafeSeating, isChairValid } from '../utils/seatingValidator';
import { playSfx } from '../utils/soundFx';
import { GameContext } from './useGame';
import { api } from '../services/api';

const CHAIR_FACING_ORDER = ['N', 'W', 'S', 'E'];
const STORAGE_KEY = 'pocket_pantry_milestone1_v1';
const WILD_FORAGE_COOLDOWN_MS = 60_000;
const HARVEST_CROPS = {
  honeyberry: INGREDIENT_CATALOG.honeyberry,
  golden_wheat: INGREDIENT_CATALOG.golden_wheat,
  starlight_mint: INGREDIENT_CATALOG.starlight_mint,
  starflower: INGREDIENT_CATALOG.starflower,
  mooncap: INGREDIENT_CATALOG.mooncap,
  sunstone_fruit: INGREDIENT_CATALOG.sunstone_fruit,
};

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
  return {
    ...member,
    level,
    staffXp,
    baseStamina,
    maxStamina,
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
    wallSegments:
      parsed.wallSegments && typeof parsed.wallSegments === 'object'
        ? parsed.wallSegments
        : initial.wallSegments,
    selectedTool: migrateSelectedTool(parsed.selectedTool, initial.selectedTool),
    inventory: {
      ...initial.inventory,
      ...savedInventory,
      ingredients: cleanedIngredients,
      spoiled: recoveredSpoiled,
      seeds: mergeSavedItems(initial.inventory.seeds, savedInventory.seeds),
      runes: mergeSavedItems(initial.inventory.runes, savedInventory.runes),
    },
    recipes: initial.recipes.map((recipe) => {
      const saved = savedRecipes.find((item) => item.id === recipe.id);
      return saved ? { ...recipe, unlocked: saved.unlocked } : recipe;
    }),
    gardenPlots:
      Array.isArray(parsed.gardenPlots) && parsed.gardenPlots.length === 6
        ? parsed.gardenPlots
        : createInitialGardenPlots(),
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
    staffRoster: (savedRoster
      ? initial.staffRoster.map((def) => {
          const found = savedRoster.find((s) => s.id === def.id);
          return found ? { ...def, ...found } : def;
        })
      : initial.staffRoster).map((member) => {
        const level = Math.min(MAX_STAFF_LEVEL, Math.max(1, Number(member.level) || 1));
        const baseStamina = member.baseStamina || 100;
        return {
          ...member,
          level,
          baseStamina,
          maxStamina: Math.round(baseStamina * (1 + (level - 1) * 0.01)),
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
    customers: Array.isArray(parsed.customers) ? parsed.customers : [],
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

function hasInventoryItems(inventory, itemIds) {
  const required = itemIds.reduce((counts, id) => {
    counts[id] = (counts[id] || 0) + 1;
    return counts;
  }, {});
  return Object.entries(required).every(([id, quantity]) => {
    const collection = itemCollection(inventory, id);
    const item = collection && inventory[collection].find((entry) => entry.id === id);
    return item && item.qty >= quantity;
  });
}

function consumeInventoryItems(inventory, itemIds) {
  const required = itemIds.reduce((counts, id) => {
    counts[id] = (counts[id] || 0) + 1;
    return counts;
  }, {});
  const next = { ...inventory };
  Object.entries(required).forEach(([id, quantity]) => {
    const collection = itemCollection(inventory, id);
    if (collection) {
      next[collection] = inventory[collection].map((item) =>
        item.id === id ? { ...item, qty: item.qty - quantity } : item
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

function hasStorageSpaceForRewards(inventory, grid, rewards = []) {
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
    ingredients: [...inventory.ingredients],
    spoiled: [...(inventory.spoiled || [])],
    seeds: [...inventory.seeds],
    runes: [...inventory.runes],
  };
  rewards.forEach((reward) => {
    const collection = reward.type === 'ingredient' ? 'ingredients' : `${reward.type}s`;
    if (!next[collection]) return;
    const cat = reward.type === 'ingredient' ? INGREDIENT_CATALOG[reward.id] : null;
    const requiresCold = cat ? cat.requiresCold : Boolean(reward.requiresCold);
    const existing = next[collection].find((item) => item.id === reward.id);

    if (existing) {
      let nextStorage = existing.storage;
      if (reward.type === 'ingredient' && (existing.qty || 0) === 0 && grid) {
        nextStorage = pickStorageForNewItem(next, grid, requiresCold, reward.qty);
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
              name: cat?.name || item.name,
              icon: cat?.icon || item.icon,
              requiresCold,
              qty: item.qty + reward.qty,
              storage: nextStorage,
              freshness: nextStorage === 'fridge' ? 100 : item.freshness ?? 100,
              expiresAt: nextExpiresAt,
            }
          : item
      );
    } else {
      const { type: itemType, qty, ...item } = reward;
      if (!['ingredient', 'seed', 'rune'].includes(itemType)) return;
      if (itemType === 'ingredient') {
        const storage = pickStorageForNewItem(next, grid, requiresCold, qty);
        next[collection] = [
          ...next[collection],
          {
            ...(cat || {}),
            ...item,
            requiresCold,
            qty,
            storage,
            freshness: 100,
            expiresAt: requiresCold && storage !== 'fridge' ? nowTs + SPOIL_DURATION_MS : null,
          },
        ];
      } else {
        next[collection] = [...next[collection], { ...item, qty }];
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
    .filter(({ recipe }) => recipe);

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
              purchase,
              thought: `×${quantity} ${chosen.recipe.name} · ${item.unitPrice}g ea`,
            }
          : customer
      ),
    },
    purchase,
  };
}

function getCustomerPurchaseDetails(guest, recipes) {
  if (guest.purchase?.items?.length) {
    return guest.purchase.items.reduce(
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
  }

  const legacyRecipe = recipes.find(
    (recipe) => recipe.id === (guest.servedRecipeId || guest.orderRecipeId)
  );
  return legacyRecipe
    ? {
        gold: legacyRecipe.unitPrice || 1,
        xp: legacyRecipe.xpPerUnit || 1,
        rep: legacyRecipe.repPerUnit || 1,
        units: 1,
      }
    : { gold: 0, xp: 0, rep: 0, units: 0 };
}

function collectFinishedBatches(grid, recipes, cafeStock, collectedAt) {
  let nextGrid = grid;
  let nextStock = cafeStock;
  const batches = [];

  for (let row = 0; row < grid.length; row += 1) {
    for (let col = 0; col < grid[row].length; col += 1) {
      const cell = nextGrid[row][col];
      if (!cell?.applianceState) continue;

      const completedSlots = cell.applianceState.slots
        .map((slot, slotIndex) => ({ slot, slotIndex }))
        .filter(({ slot }) => slot.recipeId && slot.completesAt && collectedAt >= slot.completesAt);
      if (completedSlots.length === 0) continue;

      const slots = [...cell.applianceState.slots];
      completedSlots.forEach(({ slot, slotIndex }) => {
        const recipe = recipes.find((item) => item.id === slot.recipeId);
        if (!recipe) return;
        const quantity = recipe.batchYield || 1;
        if (nextStock === cafeStock) nextStock = { ...cafeStock };
        nextStock[recipe.id] = (nextStock[recipe.id] || 0) + quantity;
        batches.push({ row, col, recipe, quantity });
        slots[slotIndex] = { recipeId: null, startedAt: null, completesAt: null };
      });

      if (slots.some((slot, index) => slot !== cell.applianceState.slots[index])) {
        if (nextGrid === grid) nextGrid = grid.map((gridRow) => [...gridRow]);
        nextGrid[row][col] = {
          ...cell,
          applianceState: { ...cell.applianceState, slots },
        };
      }
    }
  }

  return { grid: nextGrid, cafeStock: nextStock, batches };
}

function applyProgression(player, addedGold, addedXp, addedRep) {
  let nextLevel = player.level;
  let nextXp = player.xp + addedXp;
  let nextXpToNext = player.xpToNext;

  while (nextXp >= nextXpToNext) {
    nextXp -= nextXpToNext;
    nextLevel += 1;
    nextXpToNext = Math.round(nextXpToNext * 1.35);
  }

  return {
    ...player,
    level: nextLevel,
    xp: nextXp,
    xpToNext: nextXpToNext,
    gold: Math.max(0, player.gold + addedGold),
    reputation: Math.max(0, player.reputation + addedRep),
  };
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
  return getLegacyGameState() || createInitialGameState();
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

function stepToward(currRow, currCol, targetRow, targetCol) {
  let row = currRow;
  let col = currCol;
  if (row < targetRow) row += 1;
  else if (row > targetRow) row -= 1;
  else if (col < targetCol) col += 1;
  else if (col > targetCol) col -= 1;
  return { row, col };
}

function findCounterQueueTile(grid) {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c]?.objectType === 'counter') {
        const frontRow = Math.min(GRID_SIZE - 1, r + 1);
        if (!grid[frontRow][c]?.objectType) {
          return { row: frontRow, col: c };
        }
        return { row: r, col: c };
      }
    }
  }
  return { row: 3, col: 3 };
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
    floatingPopups: [],
    lastCookResult: null,
    lastApothecaryResult: null,
  };
}

export function GameProvider({ children, initialState }) {
  const [state, setState] = useState(() => initialState || loadSavedState());
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState(null);
  const [lastPlacedKey, setLastPlacedKey] = useState(null);
  const lastMaidCleanAtRef = useRef(0);
  const lastPersistedStateRef = useRef('');

  const pushToast = useCallback((message, tone = 'amber') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  const saveGameState = useCallback((keepalive = false, gameState = state) => {
    return api.post(
      '/state/save_game.php',
      { state: getPersistentGameState(gameState) },
      { keepalive }
    );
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
      const toSave = { ...state, floatingPopups: [] };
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
        .then(() => {
          lastPersistedStateRef.current = serializedState;
        })
        .catch((error) => {
          lastPersistedStateRef.current = '';
          if (keepalive) {
            console.error('Could not save game state before leaving:', error);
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

  // Unified Café Simulation & Market Restock Tick (every 1.5s)
  useEffect(() => {
    const simInterval = setInterval(() => {
      const tickNow = Date.now();
      setState((prev) => {
        let nextGrid = prev.grid;
        let nextPlayer = prev.player;
        let nextSparkles = prev.sparkles;
        let nextStats = prev.stats;
        let nextCafeStock = prev.cafeStock || {};
        let nextRoster = prev.staffRoster;
        let nextCustomers = [...(prev.customers || [])];
        let nextPopups = (prev.floatingPopups || []).filter((p) => p.expiresAt > tickNow);
        let nextMarket = prev.market;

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

        const addStaffTips = (staffId, tipAmount, nextStatus, tile) => {
          nextRoster = nextRoster.map((m) =>
            m.id === staffId
              ? applyStaffXpAndLevel(
                  {
                    ...m,
                    status: nextStatus,
                    tile: tile || m.tile,
                    tasksCompleted: m.tasksCompleted + 1,
                    tipsEarned: Math.min(m.tipsCap, m.tipsEarned + tipAmount),
                    stamina: Math.max(15, m.stamina - 2),
                  },
                  12
                )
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

        // 2) Occasional Ambient Sparkle Spawn (up to 4)
        if (nextSparkles.length < 4 && Math.random() < 0.14) {
          const openTiles = [];
          for (let r = 2; r < GRID_SIZE - 1; r++) {
            for (let c = 2; c < GRID_SIZE - 1; c++) {
              if (!nextGrid[r][c].objectType && !nextSparkles.some((s) => s.row === r && s.col === c)) {
                openTiles.push({ row: r, col: c });
              }
            }
          }
          if (openTiles.length > 0) {
            const pick = openTiles[Math.floor(Math.random() * openTiles.length)];
            nextSparkles = [
              ...nextSparkles,
              { id: `sp_${tickNow}_${Math.random().toString(36).slice(2, 5)}`, row: pick.row, col: pick.col },
            ];
          }
        }

        // 3) Advance Existing Customers
        const counterSpot = findCounterQueueTile(nextGrid);
        const counterCount = nextGrid.flat().filter((cell) => cell.objectType === 'counter').length;
        const validChairs = findAllValidChairs(nextGrid);
        const updatedCustomers = [];

        for (const cust of nextCustomers) {
          if (cust.state === 'leaving') continue;

          if (cust.state === 'entering') {
            const stillValid = isChairValid(nextGrid, cust.seatRow, cust.seatCol);
            if (!stillValid) continue;
            const nextPos = stepToward(cust.row, cust.col, cust.seatRow, cust.seatCol);
            if (nextPos.row === cust.seatRow && nextPos.col === cust.seatCol) {
              updatedCustomers.push({
                ...cust,
                row: nextPos.row,
                col: nextPos.col,
                state: 'seated',
                seatedAt: tickNow,
              });
            } else {
              updatedCustomers.push({ ...cust, row: nextPos.row, col: nextPos.col });
            }
            continue;
          }

          if (cust.state === 'seated') {
            if (!isChairValid(nextGrid, cust.seatRow, cust.seatCol)) continue;
            updatedCustomers.push(cust);
            continue;
          }

          if (cust.state === 'eating') {
            if (tickNow - (cust.eatingAt || tickNow) >= 4200) {
              // 45% chance to leave a cozy floor crumb sparkle near the seat
              if (nextSparkles.length < 5 && Math.random() < 0.45) {
                const crumbRow = Math.min(GRID_SIZE - 1, cust.seatRow + 1);
                const crumbCol = cust.seatCol;
                if (
                  !nextGrid[crumbRow]?.[crumbCol]?.objectType &&
                  !nextSparkles.some((s) => s.row === crumbRow && s.col === crumbCol)
                ) {
                  nextSparkles = [
                    ...nextSparkles,
                    { id: `sp_${tickNow}_c`, row: crumbRow, col: crumbCol },
                  ];
                }
              }
              updatedCustomers.push({
                ...cust,
                state: 'queuing_counter',
                targetRow: counterSpot?.row ?? cust.row,
                targetCol: counterSpot?.col ?? cust.col,
                thought: counterCount === 0 ? 'No Counter! Place a Counter to collect payment' : cust.thought,
              });
            } else {
              updatedCustomers.push(cust);
            }
            continue;
          }

          if (cust.state === 'queuing_counter') {
            if (!counterSpot || counterCount === 0) {
              updatedCustomers.push({
                ...cust,
                state: 'paying',
                payingAt: tickNow,
                thought: 'No Counter! Place a Counter to collect payment',
              });
              continue;
            }
            const nextPos = stepToward(cust.row, cust.col, counterSpot.row, counterSpot.col);
            if (nextPos.row === counterSpot.row && nextPos.col === counterSpot.col) {
              updatedCustomers.push({
                ...cust,
                row: nextPos.row,
                col: nextPos.col,
                state: 'paying',
                payingAt: tickNow,
              });
            } else {
              updatedCustomers.push({ ...cust, row: nextPos.row, col: nextPos.col });
            }
            continue;
          }

          updatedCustomers.push(cust);
        }
        nextCustomers = updatedCustomers;

        // 4) Spawn New Forest Critter Customers (scaled by Active Seats & Reputation)
        const maxGuests = Math.min(validChairs.length, 6);
        if (nextCustomers.length < maxGuests) {
          const spawnChance = Math.min(0.65, 0.22 + validChairs.length * 0.06 + nextPlayer.reputation * 0.003);
          if (Math.random() < spawnChance) {
            const freeChairs = validChairs.filter(
              (ch) => !nextCustomers.some((c) => c.seatRow === ch.row && c.seatCol === ch.col)
            );
            if (freeChairs.length > 0) {
              const chosenChair = freeChairs[Math.floor(Math.random() * freeChairs.length)];
              const critter = CUSTOMER_CRITTERS[Math.floor(Math.random() * CUSTOMER_CRITTERS.length)];
              nextCustomers.push({
                id: `cust_${tickNow}_${Math.random().toString(36).slice(2, 6)}`,
                critterId: critter.id,
                name: critter.name,
                row: 11,
                col: 6,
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

        // 5) Active Staff Automation
        const activeMaids = getActiveStaffForRole(nextRoster, prev.staffSlots, 'Maid');
        const activeWaiters = getActiveStaffForRole(nextRoster, prev.staffSlots, 'Waiter');
        const activeCashiers = getActiveStaffForRole(nextRoster, prev.staffSlots, 'Cashier');
        const equippedPet = prev.pets.find((p) => p.id === prev.equippedPetId);
        const petRepMult = equippedPet?.bonusType === 'rep' ? 1 + equippedPet.bonusPct / 100 : 1;
        const petGoldPct = equippedPet?.bonusType === 'gold' ? equippedPet.bonusPct : 0;
        const petXpPct = equippedPet?.bonusType === 'xp' ? equippedPet.bonusPct : 0;

        // 5a) Maid Auto-Clean + Cleaning Incentives
        if (activeMaids.length > 0 && nextSparkles.length > 0) {
          const maid = activeMaids[0];
          const maidCooldown = Math.max(3000, 6200 - maid.level * 700);
          if (tickNow - lastMaidCleanAtRef.current >= maidCooldown) {
            lastMaidCleanAtRef.current = tickNow;
            const [cleaned, ...restSparkles] = nextSparkles;
            nextSparkles = restSparkles;
            const gainedGold = (maid.cleanGold || 12) + (maid.level - 1) * 3;
            const gainedRep = Math.max(1, Math.round(((maid.cleanRep || 2) + (maid.level - 1)) * petRepMult));
            nextPlayer = applyProgression(nextPlayer, gainedGold, 5, gainedRep);
            nextStats = { ...nextStats, sparklesCleaned: nextStats.sparklesCleaned + 1 };
            addStaffTips(maid.id, 4 + maid.level, 'Cleaning', { row: cleaned.row, col: cleaned.col });
            addPopup(cleaned.row, cleaned.col, `+${gainedGold}G +${gainedRep} Rep!`, 'emerald');
          }
        }

        // 5b) Server / Waiter Auto-Stock Finished Appliance Batches
        if (activeWaiters.length > 0) {
          const waiter = activeWaiters[0];
          const collected = collectFinishedBatches(
            nextGrid,
            prev.recipes,
            nextCafeStock,
            tickNow
          );
          nextGrid = collected.grid;
          nextCafeStock = collected.cafeStock;
          collected.batches.forEach(({ row, col, recipe, quantity }) => {
            addStaffTips(
              waiter.id,
              (waiter.tipBonus || 6) + (waiter.level - 1) * 2,
              'Stocking',
              { row, col }
            );
            addPopup(row, col, `+${quantity} ${recipe.name} Stocked!`, 'emerald');
          });
          if (collected.batches.length > 0) {
            nextStats = {
              ...nextStats,
              dishesStocked: (nextStats.dishesStocked || 0) + collected.batches.length,
            };
          }
        }

        // 5c) Open-shelf customers buy any available dish without a specific order.
        for (const guest of nextCustomers.filter((customer) => customer.state === 'seated')) {
          const purchaseResult = processCustomerPurchaseInState(
            {
              ...prev,
              grid: nextGrid,
              cafeStock: nextCafeStock,
              customers: nextCustomers,
            },
            guest.id,
            tickNow
          );
          nextCafeStock = purchaseResult.state.cafeStock || nextCafeStock;
          nextCustomers = purchaseResult.state.customers;
          if (purchaseResult.purchase) {
            const purchasedItem = purchaseResult.purchase.items[0];
            const recipe = prev.recipes.find((item) => item.id === purchasedItem.recipeId);
            nextStats = {
              ...nextStats,
              dishesServed: (nextStats.dishesServed || 0) + purchaseResult.purchase.unitsBought,
              unitsSold: (nextStats.unitsSold || 0) + purchaseResult.purchase.unitsBought,
            };
            if (activeWaiters.length > 0) {
              const waiter = activeWaiters[0];
              addStaffTips(
                waiter.id,
                (waiter.tipBonus || 6) + (waiter.level - 1) * 2,
                'Serving',
                { row: guest.seatRow, col: guest.seatCol }
              );
              addPopup(
                guest.seatRow,
                guest.seatCol,
                `Delivered ${purchaseResult.purchase.unitsBought} ${recipe?.name || 'treat'}!`,
                'amber'
              );
            }
          }
        }

        // 5c) Cashier Auto-Checkout at Counter
        if (counterCount > 0 && activeCashiers.length > 0) {
          const cashier = activeCashiers[0];
          const payingGuest = nextCustomers.find((c) => c.state === 'paying');
          if (payingGuest) {
            const purchase = getCustomerPurchaseDetails(payingGuest, prev.recipes);
            const cashierGoldPct = (cashier.goldBonusPct || 12) + (cashier.level - 1) * 6;
            const earnedGold = Math.round(purchase.gold * (1 + (petGoldPct + cashierGoldPct) / 100));
            const earnedRep = Math.round(purchase.rep * petRepMult);
            const earnedXp = Math.round(purchase.xp * (1 + petXpPct / 100));

            nextPlayer = applyProgression(nextPlayer, earnedGold, earnedXp, earnedRep);
            nextCustomers = nextCustomers.filter((c) => c.id !== payingGuest.id);
            addStaffTips(cashier.id, 6 + cashier.level * 2, 'Checking Out', counterSpot);
            addPopup(
              counterSpot.row,
              counterSpot.col,
              `+${earnedGold}G · ${purchase.units} treats`,
              'emerald'
            );
          }
        }

        return {
          ...prev,
          player: nextPlayer,
          grid: nextGrid,
          inventory: nextInventory,
          sparkles: nextSparkles,
          stats: nextStats,
          cafeStock: nextCafeStock,
          staffRoster: nextRoster,
          customers: nextCustomers,
          floatingPopups: nextPopups,
          market: nextMarket,
        };
      });
    }, 1500);

    return () => clearInterval(simInterval);
  }, []);

  const seating = useMemo(() => evaluateCafeSeating(state.grid), [state.grid]);

  const bonuses = useMemo(() => {
    const equippedPet = state.pets.find((p) => p.id === state.equippedPetId) || null;
    const activeCashiers = getActiveStaffForRole(state.staffRoster || [], state.staffSlots || {}, 'Cashier');
    const activeMaids = getActiveStaffForRole(state.staffRoster || [], state.staffSlots || {}, 'Maid');
    const activeWaiters = getActiveStaffForRole(state.staffRoster || [], state.staffSlots || {}, 'Waiter');
    const cashier = activeCashiers[0] || null;
    const maid = activeMaids[0] || null;

    const goldBonusPct =
      (equippedPet?.bonusType === 'gold' ? equippedPet.bonusPct : 0) +
      (cashier ? (cashier.goldBonusPct || 12) + (cashier.level - 1) * 6 : 0);

    const repBonusPct = equippedPet?.bonusType === 'rep' ? equippedPet.bonusPct : 0;
    const xpBonusPct = equippedPet?.bonusType === 'xp' ? equippedPet.bonusPct : 0;
    const speedBonusPct = cashier
      ? Math.min(50, (cashier.speedBonusPct || 15) + (cashier.level - 1) * 5)
      : 0;

    return {
      equippedPet,
      goldBonusPct,
      repBonusPct,
      xpBonusPct,
      speedBonusPct,
      hasActiveMaid: activeMaids.length > 0,
      hasActiveCashier: activeCashiers.length > 0,
      hasActiveWaiter: activeWaiters.length > 0,
      maidRepPerSparkle: maid ? (maid.cleanRep || 2) + (maid.level - 1) : 0,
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
      api.post('/cafe/save_tile.php', {
        action: 'place',
        row,
        col,
        objectType,
        facing,
      }).catch((error) => pushToast(error.message || 'Could not save café tile.', 'rose'));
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
                    }
                  : c
              )
            : r
        );

        playSfx('pop', prev.settings);
        setLastPlacedKey(`${row},${col}`);
        pushToast(`Placed ${catalogItem?.name || 'item'} from Stash!`, 'emerald');

        return {
          ...prev,
          grid: nextGrid,
          stash: prev.stash.filter((item) => item.stashId !== stashId),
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
            return { ...cell, objectType: null, facing: 'S', theme_id: null, variant_id: null, applianceState: null };
          }
          if (rowIndex === toRow && colIndex === toCol) {
            return {
              ...cell,
              objectType: source.objectType,
              facing: source.facing,
              theme_id: source.theme_id || null,
              variant_id: source.variant_id || null,
              applianceState: source.applianceState ? structuredClone(source.applianceState) : null,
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
      stash: structuredClone(snapshot.stash || prev.stash),
      player: { ...prev.player, gold: snapshot.gold ?? prev.player.gold },
    }));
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

  const setWallSwatch = useCallback((swatchId, segmentKey = null) => {
    setState((prev) => ({
      ...prev,
      ...(segmentKey
        ? { wallSegments: { ...(prev.wallSegments || {}), [segmentKey]: swatchId } }
        : { wallSwatch: swatchId }),
    }));
    if (!segmentKey) {
      api.post('/cafe/save_tile.php', {
        action: 'wall',
        row: 0,
        col: 0,
        floorSwatch: swatchId,
      }).catch((error) => pushToast(error.message || 'Could not save wall customization.', 'rose'));
    }
  }, [pushToast]);

  const upgradeAppliance = useCallback(
    (row, col) => {
      setState((prev) => {
        const cell = prev.grid?.[row]?.[col];
        if (!cell?.applianceState) return prev;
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

        const nextIngredients = prev.inventory.ingredients.map((item) => {
          const used = recipe.ingredients[item.id] || 0;
          return used > 0 ? { ...item, qty: item.qty - used } : item;
        });

        const activeChefs = getActiveStaffForRole(
          prev.staffRoster || [],
          prev.staffSlots || {},
          'Chef'
        );
        const chef = activeChefs[0];
        const speedPct = chef
          ? Math.min(30, (chef.cookBonusPct || 2) + (chef.level - 1) * 0.5)
          : 0;
        const effectiveDurationMs = Math.max(
          3000,
          Math.round(recipe.durationSec * 1000 * (1 - speedPct / 100))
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

        playSfx('cook', prev.settings);

        const nextRoster = chef
          ? (prev.staffRoster || []).map((m) =>
              m.id === chef.id
                ? applyStaffXpAndLevel(
                    {
                      ...m,
                      status: 'Working',
                      tasksCompleted: m.tasksCompleted + 1,
                      tipsEarned: Math.min(m.tipsCap, m.tipsEarned + 4),
                      stamina: Math.max(15, m.stamina - 2),
                    },
                    12
                  )
                : m
            )
          : prev.staffRoster;

        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            ingredients: nextIngredients,
          },
          grid: nextGrid,
          staffRoster: nextRoster,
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

        playSfx('collect', prev.settings);
        pushToast(`+${quantity} ${recipe.name} Stocked!`, 'emerald');

        return {
          ...prev,
          grid: nextGrid,
          cafeStock: {
            ...prev.cafeStock,
            [recipe.id]: (prev.cafeStock?.[recipe.id] || 0) + quantity,
          },
          stats: {
            ...prev.stats,
            dishesStocked: (prev.stats.dishesStocked || 0) + 1,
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
          staffRoster: prev.staffRoster.map((m) =>
            m.id === staffId
              ? {
                  ...m,
                  hired: true,
                  level: nextLevel,
                  staffXp: (m.staffXp || 0) + (member.hired ? 25 : 0),
                  status: shouldAutoAssign ? 'Working' : m.status,
                  capacity: m.capacity + (member.hired ? 1 : 0),
                  baseStamina: m.baseStamina || m.maxStamina || 100,
                  maxStamina: Math.round((m.baseStamina || m.maxStamina || 100) * (1 + (nextLevel - 1) * 0.01)),
                  stamina: Math.round((m.baseStamina || m.maxStamina || 100) * (1 + (nextLevel - 1) * 0.01)),
                }
              : m
          ),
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
            m.id === staffId ? { ...m, status: 'Working' } : m
          ),
        };
      });
    },
    [pushToast]
  );

  const toggleStaffRest = useCallback(
    (staffId) => {
      setState((prev) => {
        const member = (prev.staffRoster || []).find((m) => m.id === staffId);
        if (!member || !member.hired) return prev;
        const isResting = member.status === 'Resting';
        playSfx('pop', prev.settings);
        pushToast(
          isResting
            ? `${member.name} is back on shift!`
            : `${member.name} is taking a cozy break.`,
          'amber'
        );
        return {
          ...prev,
          staffRoster: prev.staffRoster.map((m) =>
            m.id === staffId
              ? {
                  ...m,
                  status: isResting ? 'Working' : 'Resting',
                  stamina: isResting ? m.maxStamina : Math.min(m.maxStamina, m.stamina + 30),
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
        playSfx('sparkle', prev.settings);
        pushToast(`${member.name} recovered full stamina!`, 'emerald');
        return {
          ...prev,
          staffRoster: prev.staffRoster.map((m) =>
            m.id === staffId ? { ...m, stamina: m.maxStamina, status: 'Working' } : m
          ),
        };
      });
    },
    [pushToast]
  );

  const collectStaffTips = useCallback(
    (staffId) => {
      setState((prev) => {
        const member = (prev.staffRoster || []).find((m) => m.id === staffId);
        if (!member || member.tipsEarned <= 0) return prev;
        const amount = member.tipsEarned;
        playSfx('collect', prev.settings);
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
        const purchase = getCustomerPurchaseDetails(guest, prev.recipes);
        const pet = prev.pets.find((p) => p.id === prev.equippedPetId);
        const petGoldPct = pet?.bonusType === 'gold' ? pet.bonusPct : 0;
        const petRepMult = pet?.bonusType === 'rep' ? 1 + pet.bonusPct / 100 : 1;
        const petXpPct = pet?.bonusType === 'xp' ? pet.bonusPct : 0;
        const cashier = getActiveStaffForRole(
          prev.staffRoster || [],
          prev.staffSlots || {},
          'Cashier'
        )[0];
        const cashierGoldPct = cashier
          ? (cashier.goldBonusPct || 12) + (cashier.level - 1) * 6
          : 0;

        const earnedGold = Math.round(purchase.gold * (1 + (petGoldPct + cashierGoldPct) / 100));
        const earnedRep = Math.round(purchase.rep * petRepMult);
        const earnedXp = Math.round(purchase.xp * (1 + petXpPct / 100));

        playSfx('collect', prev.settings);
        pushToast(
          `Checked out ${guest.name}! +${earnedGold}G for ${purchase.units} treats`,
          'emerald'
        );

        return {
          ...prev,
          player: applyProgression(prev.player, earnedGold, earnedXp, earnedRep),
          customers: prev.customers.filter((c) => c.id !== customerId),
          floatingPopups: [
            ...(prev.floatingPopups || []).slice(-6),
            {
              id: `pop_${checkoutTime}`,
              row: guest.row,
              col: guest.col,
              text: `+${earnedGold}G · ${purchase.units} treats`,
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

        playSfx('sparkle', prev.settings);
        pushToast(`Swept floor sparkle! +${gainedGold}G +${gainedRep} Rep`, 'emerald');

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
        if (!hasStorageSpaceForRewards(prev.inventory, prev.grid, rewards)) {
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
        if (!hasStorageSpaceForRewards(prev.inventory, prev.grid, [harvest])) {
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

      const seedId = ['seed_honeyberry', 'seed_wheat', 'seed_mint'][
        Math.floor(Math.random() * 3)
      ];
      const ingredientId = ['honeyberry', 'golden_wheat', 'starlight_mint'][
        Math.floor(Math.random() * 3)
      ];
      const seed = prev.inventory.seeds.find((item) => item.id === seedId);
      const crop = HARVEST_CROPS[ingredientId];
      const ingQty = 1 + Math.floor(Math.random() * 2);
      const ingReward = {
        type: 'ingredient',
        id: ingredientId,
        ...crop,
        qty: ingQty,
        harvested: true,
      };
      const canStoreIng = hasStorageSpaceForRewards(prev.inventory, prev.grid, [ingReward]);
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
    (ingredientIds) => {
      setState((prev) => {
        if (
          !Array.isArray(ingredientIds) ||
          ingredientIds.length < 2 ||
          ingredientIds.length > 4 ||
          !hasInventoryItems({ ingredients: prev.inventory.ingredients }, ingredientIds)
        ) {
          pushToast('Choose 2–4 ingredients you have in your pantry.', 'rose');
          return prev;
        }

        const catalogRecipe = COOK_RECIPES.find(
          (recipe) => sortItemIds(recipe.ingredients) === sortItemIds(ingredientIds)
        );
        const savedRecipe = catalogRecipe && prev.recipes.find((item) => item.id === catalogRecipe.id);
        const isNewDiscovery = Boolean(catalogRecipe && savedRecipe && !savedRecipe.unlocked);
        const isKnownRecipe = Boolean(catalogRecipe && savedRecipe?.unlocked);
        const nextInventory = consumeInventoryItems(prev.inventory, ingredientIds);
        let nextPlayer = prev.player;
        let nextRecipes = prev.recipes;
        let result;
        let stats = prev.stats;

        if (isNewDiscovery) {
          nextRecipes = prev.recipes.map((recipe) =>
            recipe.id === catalogRecipe.id ? { ...recipe, unlocked: true } : recipe
          );
          stats = { ...stats, recipesDiscovered: (prev.stats.recipesDiscovered || 0) + 1 };
          result = {
            id: Date.now(),
            type: 'discovery',
            recipeId: catalogRecipe.id,
            message: `${catalogRecipe.name} is now available at the ${catalogRecipe.applianceType.replace('_', ' ')}!`,
          };
          pushToast(`New Café Recipe Unlocked: ${catalogRecipe.name}!`, 'violet');
        } else if (isKnownRecipe) {
          const sampleGold = Math.max(1, Math.round(catalogRecipe.sellGold / 2));
          const sampleXp = Math.max(1, Math.round(catalogRecipe.xpReward / 2));
          nextPlayer = applyProgression(prev.player, sampleGold, sampleXp, 0);
          result = {
            id: Date.now(),
            type: 'sample',
            recipeId: catalogRecipe.id,
            message: `Made a bonus ${catalogRecipe.name} sample! +${sampleGold} Gold and +${sampleXp} XP. It’s already in your Index.`,
          };
          pushToast(`Bonus ${catalogRecipe.name} sample crafted!`, 'emerald');
        } else {
          const snackXp = 3 + ingredientIds.length;
          nextPlayer = applyProgression(prev.player, 0, snackXp, 0);
          result = {
            id: Date.now(),
            type: 'stew',
            recipeId: null,
            message: `Experimental Stew! The cozy snack grants +${snackXp} XP.`,
          };
          pushToast('Your experiment became a cozy Experimental Stew!', 'amber');
        }

        return {
          ...prev,
          player: nextPlayer,
          inventory: { ...prev.inventory, ingredients: nextInventory.ingredients },
          recipes: nextRecipes,
          stats,
          lastCookResult: result,
        };
      });
    },
    [pushToast]
  );

  const synthesizeApothecary = useCallback(
    (inputIds) => {
      setState((prev) => {
        if (
          !Array.isArray(inputIds) ||
          inputIds.length < 2 ||
          inputIds.length > 6 ||
          !hasInventoryItems(prev.inventory, inputIds)
        ) {
          pushToast('Choose 2–6 ingredients or runes you have in your satchel.', 'rose');
          return prev;
        }

        const formula = APOTHECARY_FORMULAS.find(
          (entry) => sortItemIds(entry.inputs) === sortItemIds(inputIds)
        );
        if (!formula) {
          const consumed = consumeInventoryItems(prev.inventory, inputIds);
          const ashXp = 4 + inputIds.length;
          playSfx('pop', prev.settings);
          pushToast('Mixed a gentle Herbal Fizz! +XP earned.', 'amber');
          return {
            ...prev,
            player: applyProgression(prev.player, 0, ashXp, 1),
            inventory: consumed,
            lastApothecaryResult: {
              id: Date.now(),
              type: 'fizz',
              isNewDiscovery: false,
              stars: 2,
              name: 'Twilight Herbal Fizz',
              icon: '🫧',
              badge: 'Experimental Tonic',
              message: `A shimmering fizz that grants +${ashXp} XP and +1 Reputation.`,
            },
          };
        }

        const alreadyDiscovered = (prev.discoveredCombinations || []).some(
          (c) => c.formulaId === formula.id
        );
        const consumed = consumeInventoryItems(prev.inventory, inputIds);
        const output = { ...formula.output, type: formula.output.type, qty: 1 };
        if (
          output.type === 'ingredient' &&
          !hasStorageSpaceForRewards(consumed, prev.grid, [output])
        ) {
          const cap = getStorageCapacity(prev.grid);
          const usage = countStorageUsage(consumed);
          playSfx('error', prev.settings);
          pushToast(
            `Storage full (${usage.totalUsed}/${cap.total})! Place storage or compost spoiled food.`,
            'rose'
          );
          return prev;
        }
        const nextInventory = addInventoryItems(consumed, [output], prev.grid);
        const outputLabel = formula.output.name;
        playSfx('upgrade', prev.settings);
        pushToast(`Synthesis complete: ${outputLabel}!`, 'violet');
        return {
          ...prev,
          player: applyProgression(prev.player, 0, alreadyDiscovered ? 8 : 18, alreadyDiscovered ? 2 : 6),
          inventory: nextInventory,
          discoveredCombinations: [
            ...prev.discoveredCombinations,
            {
              id: `${formula.id}_${Date.now()}`,
              formulaId: formula.id,
              inputs: [...inputIds],
              output: { type: formula.output.type, id: formula.output.id, name: outputLabel },
              createdAt: Date.now(),
            },
          ],
          lastApothecaryResult: {
            id: Date.now(),
            type: 'formula',
            isNewDiscovery: !alreadyDiscovered,
            stars: formula.output.type === 'rune' ? 5 : 4,
            name: outputLabel,
            icon: formula.output.icon,
            badge: formula.output.type === 'rune' ? 'Arcane Rune' : formula.output.type === 'seed' ? 'Rare Seed' : 'Rare Essence',
            message: formula.output.note || formula.output.lore || `Crafted ${outputLabel} at the Alchemy Anvil!`,
          },
          stats: { ...prev.stats, syntheses: (prev.stats.syntheses || 0) + 1 },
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

  const claimTaskReward = useCallback(
    (tabKey, taskId) => {
      setState((prev) => {
        const list = prev.tasks[tabKey];
        if (!list) return prev;
        const task = list.find((t) => t.id === taskId);
        if (!task || task.claimed || getTaskProgressForState(task, prev) < task.target) return prev;

        playSfx('collect', prev.settings);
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
        playSfx('collect', prev.settings);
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
      playSfx('sparkle', prev.settings);
      pushToast(`Composted ${freedCount} spoiled items — freed ${freedCount} storage slots!`, 'emerald');
      return {
        ...prev,
        inventory: {
          ...prev.inventory,
          spoiled: [],
        },
      };
    });
  }, [pushToast]);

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
        if (!hasStorageSpaceForRewards(prev.inventory, prev.grid, [reward])) {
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

  const setActiveMode = useCallback((mode) => {
    setState((prev) => {
      playSfx('pop', prev.settings);
      return {
        ...prev,
        activeMode: mode,
        customizeOpen: mode === 'Cafe' ? prev.customizeOpen : false,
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

  const setDevGold = useCallback(async (gold) => {
    if (!import.meta.env.DEV) {
      throw new Error('Developer cheats are only available in development.');
    }
    if (!Number.isSafeInteger(gold) || gold < 0 || gold > 1_000_000_000) {
      throw new Error('Gold must be a whole number between 0 and 1,000,000,000.');
    }

    const nextState = {
      ...state,
      player: { ...state.player, gold },
    };
    const persistentState = getPersistentGameState(nextState);
    setState(nextState);

    try {
      await saveGameState(false, nextState);
      lastPersistedStateRef.current = JSON.stringify(persistentState);
      pushToast(`Gold set to ${gold.toLocaleString()}.`, 'amber');
    } catch (error) {
      lastPersistedStateRef.current = '';
      pushToast(`Gold changed, but could not save: ${error.message}`, 'rose');
      throw error;
    }
  }, [pushToast, saveGameState, state]);

  const resetDemoState = useCallback(() => {
    const fresh = createInitialGameState();
    setState(fresh);
    setLastPlacedKey(null);
    pushToast('Demo café reset to fresh starter state!', 'amber');
  }, [pushToast]);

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

  const storageInfo = useMemo(
    () => ({
      capacities: getStorageCapacity(state.grid),
      usage: countStorageUsage(state.inventory),
    }),
    [state.grid, state.inventory]
  );

  const value = {
    state,
    now,
    toast,
    lastPlacedKey,
    seating,
    bonuses,
    storageInfo,
    pushToast,
    saveGameState,
    placeTileObject,
    placeStashedItem,
    moveTileObject,
    removeTileObject,
    rotateObject,
    setFloorSwatch,
    restoreCafeLayout,
    applyCafeTheme,
    setWallSwatch,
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
    clearCookResult,
    clearApothecaryResult,
    claimTaskReward,
    markMailRead,
    claimMailGift,
    claimMailAttachment,
    unlockRecipe,
    moveIngredientStorage,
    compostSpoiledFood,
    restockIngredient,
    setActiveMode,
    toggleWallCutaway,
    toggleCustomize,
    setSelectedTool,
    rotateBrushFacing,
    updateSettings,
    ...(import.meta.env.DEV ? { setDevGold } : {}),
    resetDemoState,
    getTaskProgress,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
