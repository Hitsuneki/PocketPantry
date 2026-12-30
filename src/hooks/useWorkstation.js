import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, LayoutGrid, Package, Sparkles, Sprout } from 'lucide-react';
import { CAULDRON_FORMULAS, RUNE_ALTAR_FORMULAS } from '../data/apothecary';
import { INGREDIENT_CATALOG } from '../data/catalog';
import { COOK_RECIPES, sortItemIds } from '../data/recipes';
import {
  DEFAULT_STATION_BACKGROUNDS,
  STATION_THEMES,
  WORKSTATION_BACKGROUNDS,
  getStationTheme,
  getWorkstationBackground,
} from '../data/stationThemes';
import { useGame } from '../context/useGame';
import { useTutorial } from '../context/useTutorial';
import { playSfx } from '../utils/soundFx';
import {
  WORKSTATION_IDS,
  getCleanlinessSpeedMultiplier,
  getCleanlinessTone,
  getGrimeOpacity,
  getGrimeTier,
  getStationCleanliness,
  isStationTooDirty,
} from '../utils/workstationCleanliness';

const KITCHEN_TABS = [
  { id: 'all', label: 'All Goods', icon: LayoutGrid },
  { id: 'crops', label: 'Crops & Herbs', icon: Sprout },
  { id: 'pantry', label: 'Pantry Staples', icon: Package },
  { id: 'spices', label: 'Spices & Rare', icon: Flame },
];

const ALCHEMY_TABS = [
  { id: 'all', label: 'All Reagents', icon: LayoutGrid },
  { id: 'crops', label: 'Flora & Herbs', icon: Sprout },
  { id: 'pantry', label: 'Pantry & Beans', icon: Package },
  { id: 'runes', label: 'Arcane Runes', icon: Sparkles },
];

function classifyKitchenItem(item) {
  if (item.fantasyType === 'botanica' || item.harvested) return 'crops';
  const cat = (item.fantasyCategory || '').toLowerCase();
  if (cat.includes('spice') || cat.includes('sweet') || cat.includes('essence')) return 'spices';
  return 'pantry';
}

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Headless workstation hook encapsulating:
 *  - Material inventory normalization, category filtering & search
 *  - Slot management, stock validation & minimum-ingredient rules
 *  - Live recipe / formula / rune matching preview
 *  - Smooth crafting state machine ('idle' -> 'crafting' -> 'result') with rotating cozy messages
 *  - Edge-arrow navigation & tutorial spotlight synchronization
 *
 * UI components stay purely presentational and freely swappable.
 */
export function useWorkstation(stationId) {
  const theme = useMemo(() => getStationTheme(stationId), [stationId]);
  const isKitchen = theme.wing === 'kitchen';

  const {
    state,
    experimentCook,
    synthesizeApothecary,
    inscribeRune,
    clearCookResult,
    clearApothecaryResult,
    setWorkspaceStation,
    scrubWorkstation,
    updateSettings,
  } = useGame();

  const {
    isActive: tutorialActive,
    currentStep: tutorialStep,
    setDynamicTarget,
    notifyAction,
  } = useTutorial();

  const [trackedStationId, setTrackedStationId] = useState(theme.id);
  const [slots, setSlots] = useState(() => Array(theme.slotCount).fill(null));
  const [slotDropKeys, setSlotDropKeys] = useState(() => Array(theme.slotCount).fill(0));
  const [batchCount, setBatchCount] = useState(1);
  const [lastPoppedSlot, setLastPoppedSlot] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [dropping, setDropping] = useState(false);
  const [crafting, setCrafting] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [craftProgress, setCraftProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);

  const rafRef = useRef(null);
  const msgTimerRef = useRef(null);
  const dropTimerRef = useRef(null);
  const revealTimerRef = useRef(null);

  // Reset local state during render if the hook is reused across station IDs
  if (trackedStationId !== theme.id) {
    setTrackedStationId(theme.id);
    setSlots(Array(theme.slotCount).fill(null));
    setSlotDropKeys(Array(theme.slotCount).fill(0));
    setBatchCount(1);
    setLastPoppedSlot(null);
    setActiveCategory('all');
    setSearch('');
    setDropping(false);
    setCrafting(false);
    setRevealing(false);
    setCraftProgress(0);
    setMessageIndex(0);
  }

  // Cancel any active animation/timer cleanly on station switch or unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (msgTimerRef.current) clearInterval(msgTimerRef.current);
      if (dropTimerRef.current) clearTimeout(dropTimerRef.current);
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    };
  }, [theme.id]);

  const isBusy = dropping || crafting || revealing;

  // Inventory materials available for this workstation
  const materials = useMemo(() => {
    if (isKitchen) {
      return (state.inventory?.ingredients || [])
        .filter((item) => (item.qty || 0) > 0)
        .map((item) => ({
          ...item,
          artType: 'ingredient',
          drawerCategory: classifyKitchenItem(item),
          categoryLabel: item.fantasyCategory || item.category || 'Pantry',
        }));
    }

    return [
      ...(state.inventory?.ingredients || []).map((item) => ({
        ...item,
        artType: 'ingredient',
        drawerCategory: item.fantasyType === 'botanica' || item.harvested ? 'crops' : 'pantry',
        categoryLabel: item.fantasyCategory || (item.harvested ? 'Flora' : 'Pantry'),
      })),
      ...(state.inventory?.runes || []).map((item) => ({
        ...item,
        artType: 'rune',
        drawerCategory: 'runes',
        categoryLabel: 'Arcane Rune',
      })),
    ].filter((item) => (item.qty || 0) > 0);
  }, [isKitchen, state.inventory?.ingredients, state.inventory?.runes]);

  const categoryTabs = isKitchen ? KITCHEN_TABS : ALCHEMY_TABS;

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((item) => {
      if (activeCategory !== 'all' && item.drawerCategory !== activeCategory) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [materials, activeCategory, search]);

  const slottedIds = useMemo(() => slots.filter(Boolean), [slots]);

  const slottedCounts = useMemo(
    () =>
      slottedIds.reduce((acc, id) => {
        acc[id] = (acc[id] || 0) + 1;
        return acc;
      }, {}),
    [slottedIds]
  );

  const slotItems = useMemo(
    () => slots.map((id) => (id ? materials.find((m) => m.id === id) || null : null)),
    [slots, materials]
  );

  const addMaterial = useCallback(
    (itemId) => {
      if (isBusy) return;
      const item = materials.find((entry) => entry.id === itemId);
      if (!item || (slottedCounts[itemId] || 0) >= item.qty) return;
      const openIndex = slots.findIndex((slot) => slot === null);
      if (openIndex < 0) return;

      playSfx('item-click', state.settings);
      setSlots((current) =>
        current.map((slot, index) => (index === openIndex ? itemId : slot))
      );
      setSlotDropKeys((current) =>
        current.map((stamp, index) => (index === openIndex ? stamp + 1 : stamp))
      );
      setBatchCount(1);
      setLastPoppedSlot({ index: openIndex, stamp: Date.now() });
    },
    [isBusy, materials, slottedCounts, slots, state.settings]
  );

  const removeSlot = useCallback(
    (index) => {
      if (isBusy) return;
      if (slots[index]) playSfx('return-item', state.settings);
      setSlots((current) =>
        current.map((slot, slotIndex) => (slotIndex === index ? null : slot))
      );
      setBatchCount(1);
    },
    [isBusy, slots, state.settings]
  );

  const clearSlots = useCallback(() => {
    if (isBusy) return;
    setSlots(Array(theme.slotCount).fill(null));
    setBatchCount(1);
    setLastPoppedSlot(null);
  }, [isBusy, theme.slotCount]);

  // Live Recipe / Formula / Rune matching
  const outcomePreview = useMemo(() => {
    if (slottedIds.length < 2) return null;
    const sortedInput = sortItemIds(slottedIds);

    if (isKitchen) {
      const wingRecipes = COOK_RECIPES.filter((r) => r.stationWing === theme.id);
      const matchingRecipe = wingRecipes.find(
        (r) => sortItemIds(r.ingredients) === sortedInput
      );
      const isKnownMatch = Boolean(
        matchingRecipe && state.firstDiscoveries?.[matchingRecipe.id]
      );

      if (isKnownMatch) {
        return {
          known: true,
          name: matchingRecipe.name,
          artType: 'recipe',
          artId: matchingRecipe.id,
          caption: `Ready to ${theme.actionLabel}`,
          subtitle: matchingRecipe.fantasyCategory || `${theme.subtitle} Classic`,
        };
      }

      return {
        known: false,
        name: 'Mystery Creation',
        caption: `${slottedIds.length}/${theme.slotCount} Slotted`,
        subtitle: 'Add more ingredients or test this blend!',
      };
    }

    if (theme.id === 'cauldron') {
      const brewMatch = COOK_RECIPES.find(
        (r) => r.fantasyType === 'cauldron_brews' && sortItemIds(r.ingredients) === sortedInput
      );
      if (brewMatch && state.firstDiscoveries?.[brewMatch.id]) {
        return {
          known: true,
          name: brewMatch.name,
          artType: 'recipe',
          artId: brewMatch.id,
          caption: 'Ready to Brew',
          subtitle: 'Cauldron Brew · Café Stock',
        };
      }

      const formulaMatch = CAULDRON_FORMULAS.find(
        (f) => sortItemIds(f.inputs) === sortedInput
      );
      const formulaKnown = Boolean(
        formulaMatch &&
          (state.firstDiscoveries?.[formulaMatch.id] ||
            state.firstDiscoveries?.[formulaMatch.output?.id])
      );
      if (formulaKnown) {
        return {
          known: true,
          name: formulaMatch.output.name,
          artType: formulaMatch.output.type === 'rune' ? 'rune' : formulaMatch.output.type,
          artId: formulaMatch.output.id,
          caption: 'Ready to Craft',
          subtitle:
            formulaMatch.output.type === 'seed' ? 'Evolved Flora Seed' : 'Rare Pantry Good',
        };
      }

      return {
        known: false,
        name: 'Mystery Infusion',
        caption: `${slottedIds.length}/${theme.slotCount} Slotted`,
        subtitle: 'Add more reagents or brew to discover!',
      };
    }

    // Rune Altar
    const runeFormula = RUNE_ALTAR_FORMULAS.find(
      (f) => sortItemIds(f.inputs) === sortedInput
    );
    const runeKnown = Boolean(
      runeFormula &&
        (state.firstDiscoveries?.[runeFormula.id] ||
          state.firstDiscoveries?.[runeFormula.output?.id])
    );
    if (runeKnown) {
      return {
        known: true,
        name: runeFormula.output.name,
        artType: 'rune',
        artId: runeFormula.output.id,
        caption: 'Ready to Inscribe',
        subtitle: runeFormula.fantasyCategory || 'Arcane Sigil',
      };
    }

    return {
      known: false,
      name: slottedIds.length < theme.minRequired ? 'Attuning Pattern' : 'Mystery Sigil',
      caption: `${slottedIds.length}/${theme.slotCount} Sigils`,
      subtitle:
        slottedIds.length < theme.minRequired
          ? `Place ${theme.minRequired - slottedIds.length} more to complete the circle`
          : 'All 4 sigils placed — inscribe to reveal!',
    };
  }, [
    isKitchen,
    slottedIds,
    state.firstDiscoveries,
    theme.actionLabel,
    theme.id,
    theme.minRequired,
    theme.slotCount,
    theme.subtitle,
  ]);

  // Tutorial Step 8 (bake_craft): spotlight Pantry drawer until a valid bake recipe is slotted
  const hasReadyBakeMatch = useMemo(() => {
    if (theme.id !== 'bake' || slottedIds.length < 2) return false;
    const key = sortItemIds(slottedIds);
    return COOK_RECIPES.some(
      (r) => r.stationWing === 'bake' && sortItemIds(r.ingredients) === key
    );
  }, [theme.id, slottedIds]);

  useEffect(() => {
    if (!tutorialActive || tutorialStep?.id !== 'bake_craft' || theme.id !== 'bake') {
      return undefined;
    }

    if (hasReadyBakeMatch) {
      setDynamicTarget({
        target: 'station-bake-action',
        actionHint: 'Ingredients ready! Click Bake to craft your pastry',
      });
    } else {
      setDynamicTarget({
        target: 'station-bake-drawer',
        actionHint: 'Pick Cloud-Wheat + Dewdrop Butter (+ Honeyberry) from the drawer',
      });
    }
    return undefined;
  }, [tutorialActive, tutorialStep?.id, theme.id, hasReadyBakeMatch, setDynamicTarget]);

  const isStationLocked =
    state.player.level < theme.unlockLevel && !state.devUnlocksActive;
  const cleanliness = getStationCleanliness(state.workstationCleanliness, theme.id);
  const grimeTier = getGrimeTier(cleanliness);
  const grimeOpacity = getGrimeOpacity(cleanliness);
  const cleanlinessTone = getCleanlinessTone(cleanliness);
  const speedMultiplier = getCleanlinessSpeedMultiplier(cleanliness);
  const isDirtyLocked = isStationTooDirty(cleanliness);
  const neededCount = Math.max(0, theme.minRequired - slottedIds.length);
  const canCraft =
    !isBusy && !isStationLocked && !isDirtyLocked && slottedIds.length >= theme.minRequired;

  // Lookup map of owned quantities & display names across ingredients and runes
  const inventoryLookup = useMemo(() => {
    const map = new Map();
    for (const item of state.inventory?.ingredients || []) {
      map.set(item.id, { name: item.name, qty: Number(item.qty) || 0 });
    }
    for (const item of state.inventory?.runes || []) {
      map.set(item.id, { name: item.name, qty: Number(item.qty) || 0 });
    }
    return map;
  }, [state.inventory?.ingredients, state.inventory?.runes]);

  // Compute maximum craftable batches for an arbitrary input ID list
  const computeMaxBatches = useCallback(
    (inputIds) => {
      if (!Array.isArray(inputIds) || inputIds.length === 0) return 0;
      const req = inputIds.reduce((acc, id) => {
        acc[id] = (acc[id] || 0) + 1;
        return acc;
      }, {});
      let limit = 99;
      for (const [id, needed] of Object.entries(req)) {
        const owned = inventoryLookup.get(id)?.qty || 0;
        limit = Math.min(limit, Math.floor(owned / needed));
      }
      return Math.max(0, limit);
    },
    [inventoryLookup]
  );

  // Max batch count for the currently slotted combination (only enabled for already-discovered items)
  const maxBatchCount = useMemo(() => {
    if (!outcomePreview?.known || slottedIds.length < theme.minRequired) return 1;
    return Math.max(1, computeMaxBatches(slottedIds));
  }, [computeMaxBatches, outcomePreview?.known, slottedIds, theme.minRequired]);

  const effectiveBatchCount = outcomePreview?.known
    ? Math.max(1, Math.min(maxBatchCount, batchCount))
    : 1;

  // All already-discovered recipes / formulas for this workstation (for one-click Batch Craft modal)
  const discoveredFormulas = useMemo(() => {
    const discoveries = state.firstDiscoveries || {};
    const combos = state.discoveredCombinations || [];
    const buildInputs = (inputs) => {
      const grouped = inputs.reduce((acc, id) => {
        acc[id] = (acc[id] || 0) + 1;
        return acc;
      }, {});
      return Object.entries(grouped).map(([id, needed]) => {
        const ownedEntry = inventoryLookup.get(id);
        const fallbackName =
          ownedEntry?.name ||
          INGREDIENT_CATALOG[id]?.name ||
          RUNE_ALTAR_FORMULAS.find((f) => f.output?.id === id)?.output?.name ||
          id.replaceAll('_', ' ');
        return {
          id,
          name: fallbackName,
          needed,
          owned: ownedEntry?.qty || 0,
        };
      });
    };

    const items = [];

    if (isKitchen) {
      for (const recipe of COOK_RECIPES) {
        if (recipe.stationWing !== theme.id) continue;
        if (!discoveries[recipe.id]) continue;
        items.push({
          id: recipe.id,
          name: recipe.name,
          subtitle: recipe.fantasyCategory || `${theme.subtitle} Dish`,
          artType: 'recipe',
          artId: recipe.id,
          inputs: recipe.ingredients,
          yieldPerBatch: recipe.batchYield || 1,
          maxBatches: computeMaxBatches(recipe.ingredients),
          inputDetails: buildInputs(recipe.ingredients),
        });
      }
    } else if (theme.id === 'cauldron') {
      for (const brew of COOK_RECIPES) {
        if (brew.fantasyType !== 'cauldron_brews') continue;
        if (!discoveries[brew.id]) continue;
        items.push({
          id: brew.id,
          name: brew.name,
          subtitle: 'Cauldron Brew · Café Stock',
          artType: 'recipe',
          artId: brew.id,
          inputs: brew.ingredients,
          yieldPerBatch: brew.batchYield || 3,
          maxBatches: computeMaxBatches(brew.ingredients),
          inputDetails: buildInputs(brew.ingredients),
        });
      }
      for (const formula of CAULDRON_FORMULAS) {
        const isKnown =
          Boolean(discoveries[formula.id]) ||
          Boolean(discoveries[formula.output?.id]) ||
          combos.some((c) => c.formulaId === formula.id);
        if (!isKnown) continue;
        items.push({
          id: formula.id,
          name: formula.output.name,
          subtitle: formula.output.type === 'seed' ? 'Evolved Flora Seed' : 'Synthesized Pantry Good',
          artType: formula.output.type === 'rune' ? 'rune' : formula.output.type,
          artId: formula.output.id,
          inputs: formula.inputs,
          yieldPerBatch: 1,
          maxBatches: computeMaxBatches(formula.inputs),
          inputDetails: buildInputs(formula.inputs),
        });
      }
    } else {
      for (const formula of RUNE_ALTAR_FORMULAS) {
        const isKnown =
          Boolean(discoveries[formula.id]) ||
          Boolean(discoveries[formula.output?.id]) ||
          combos.some((c) => c.formulaId === formula.id);
        if (!isKnown) continue;
        items.push({
          id: formula.id,
          name: formula.output.name,
          subtitle: formula.fantasyCategory || 'Arcane Rune',
          artType: 'rune',
          artId: formula.output.id,
          inputs: formula.inputs,
          yieldPerBatch: 1,
          maxBatches: computeMaxBatches(formula.inputs),
          inputDetails: buildInputs(formula.inputs),
        });
      }
    }

    return items.sort((a, b) => {
      if ((b.maxBatches > 0) !== (a.maxBatches > 0)) return b.maxBatches > 0 ? 1 : -1;
      return a.name.localeCompare(b.name);
    });
  }, [
    computeMaxBatches,
    inventoryLookup,
    isKitchen,
    state.discoveredCombinations,
    state.firstDiscoveries,
    theme.id,
    theme.subtitle,
  ]);

  const loadDiscoveredFormula = useCallback(
    (formula, desiredBatch = 1) => {
      if (isBusy || !formula?.inputs?.length) return;
      const padded = Array.from(
        { length: theme.slotCount },
        (_, idx) => formula.inputs[idx] || null
      );
      playSfx('pop', state.settings);
      setSlots(padded);
      setSlotDropKeys((current) => current.map((stamp, idx) => (padded[idx] ? stamp + 1 : stamp)));
      setBatchCount(Math.max(1, Math.min(formula.maxBatches || 1, desiredBatch)));
      setLastPoppedSlot({ index: Math.max(0, formula.inputs.length - 1), stamp: Date.now() });
    },
    [isBusy, state.settings, theme.slotCount]
  );

  // Normalize crafting result from GameContext
  const rawResult = isKitchen ? state.lastCookResult : state.lastApothecaryResult;

  const result = useMemo(() => {
    if (!rawResult) return null;

    if (isKitchen) {
      const recipe = rawResult.recipeId
        ? COOK_RECIPES.find((r) => r.id === rawResult.recipeId)
        : null;
      const isNoDiscovery = rawResult.type === 'no_discovery';
      const isDiscovery = rawResult.type === 'discovery';
      const yieldQty = rawResult.yieldQty || recipe?.batchYield || 1;
      const isMultiBatch = (rawResult.batchCount || 1) > 1;

      return {
        id: rawResult.id,
        status: isDiscovery ? 'discovery' : isNoDiscovery ? 'no_discovery' : 'success',
        badgeLabel: isDiscovery
          ? 'First Discovery Bonus!'
          : isNoDiscovery
            ? 'No Match'
            : isMultiBatch
              ? `Batch Ready (×${rawResult.batchCount})!`
              : 'Fresh Batch Ready!',
        categoryBadge: recipe?.fantasyCategory || null,
        name: recipe
          ? isMultiBatch
            ? `${recipe.name} ×${yieldQty}`
            : recipe.name
          : 'No Discovery',
        message: rawResult.message,
        stars: isNoDiscovery ? 0 : isDiscovery ? 5 : 4,
        artType: recipe ? 'recipe' : 'none',
        artId: recipe?.id || null,
        ctaLabel: isNoDiscovery ? 'Try Again' : 'Collect & Continue',
        leftPetId: theme.leftPetId,
        rightCritterId: theme.rightCritterId,
      };
    }

    const isNoDiscovery = rawResult.type === 'no_discovery';
    const isDiscovery = Boolean(rawResult.isNewDiscovery);
    const isMultiBatch = (rawResult.batchCount || 1) > 1;
    return {
      id: rawResult.id,
      status: isDiscovery ? 'discovery' : isNoDiscovery ? 'no_discovery' : 'success',
      badgeLabel: isDiscovery
        ? 'First Discovery Bonus!'
        : isNoDiscovery
          ? 'No Match'
          : isMultiBatch
            ? `Batch Complete (×${rawResult.batchCount})!`
            : 'Craft Complete!',
      categoryBadge: !isNoDiscovery ? rawResult.badge : null,
      name: rawResult.name,
      message: rawResult.message,
      stars: isNoDiscovery ? 0 : rawResult.stars || 4,
      artType: isNoDiscovery ? 'none' : rawResult.artType || 'none',
      artId: rawResult.artId || null,
      ctaLabel: isNoDiscovery ? 'Try Again' : 'Claim & Continue',
      leftPetId: theme.leftPetId,
      rightCritterId: theme.rightCritterId,
    };
  }, [rawResult, isKitchen, theme.leftPetId, theme.rightCritterId]);

  const phase = crafting ? 'crafting' : revealing ? 'revealing' : result ? 'result' : 'idle';

  const startCraft = useCallback(
    (overrideInputs = null, overrideBatch = null) => {
      if (isBusy || isStationLocked || isDirtyLocked) return;
      const pendingItems = Array.isArray(overrideInputs) ? [...overrideInputs] : [...slottedIds];
      if (pendingItems.length < theme.minRequired) return;

      const maxAllowed = Math.max(1, computeMaxBatches(pendingItems));
      const requestedBatch =
        overrideBatch !== null
          ? Math.max(1, Math.min(maxAllowed, Math.floor(Number(overrideBatch) || 1)))
          : effectiveBatchCount;

      if (dropTimerRef.current) {
        clearTimeout(dropTimerRef.current);
        dropTimerRef.current = null;
      }
      if (revealTimerRef.current) {
        clearTimeout(revealTimerRef.current);
        revealTimerRef.current = null;
      }

      const reducedMotion = prefersReducedMotion();
      const shouldDropBeforeClosing = Array.isArray(overrideInputs) && !reducedMotion;

      if (Array.isArray(overrideInputs)) {
        const padded = Array.from(
          { length: theme.slotCount },
          (_, idx) => pendingItems[idx] || null
        );
        setSlots(padded);
        setSlotDropKeys((current) => current.map((stamp, idx) => (padded[idx] ? stamp + 1 : stamp)));
      }

      const beginProcessing = () => {
        setDropping(false);
        setRevealing(false);
        setCrafting(true);
        setCraftProgress(0);
        setMessageIndex(0);
        playSfx('workstation-click', state.settings);

        const baseDurationMs = reducedMotion ? 260 : 2400;
        const durationMs = Math.round(baseDurationMs * speedMultiplier);
        const startedAt = performance.now();

        if (msgTimerRef.current) clearInterval(msgTimerRef.current);
        msgTimerRef.current = setInterval(() => {
          setMessageIndex((prev) => (prev + 1) % theme.loadingMessages.length);
        }, 600);

        const finishCraft = () => {
          if (theme.id === 'bake' || theme.id === 'cook') {
            experimentCook(pendingItems, theme.id, requestedBatch);
          } else if (theme.id === 'cauldron') {
            synthesizeApothecary(pendingItems, requestedBatch);
          } else {
            inscribeRune(pendingItems, requestedBatch);
          }

          setSlots(Array(theme.slotCount).fill(null));
          setBatchCount(1);
          setLastPoppedSlot(null);
          setDropping(false);
          setCrafting(false);
          setRevealing(false);
          setCraftProgress(100);
        };

        const step = (now) => {
          const elapsed = now - startedAt;
          const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
          setCraftProgress(pct);

          if (elapsed < durationMs) {
            rafRef.current = requestAnimationFrame(step);
            return;
          }

          if (msgTimerRef.current) {
            clearInterval(msgTimerRef.current);
            msgTimerRef.current = null;
          }

          setCraftProgress(100);

          // Reopen lid / surge rune crystal with a celebratory burst right before showing the reveal card
          setCrafting(false);
          setRevealing(true);
          const lidOpenDelayMs = reducedMotion ? 120 : 520;
          revealTimerRef.current = setTimeout(() => {
            revealTimerRef.current = null;
            finishCraft();
          }, lidOpenDelayMs);
        };

        rafRef.current = requestAnimationFrame(step);
      };

      // When batch-crafting from the modal on Cook, let ingredients visibly drop into the open pot first
      if (shouldDropBeforeClosing) {
        setDropping(true);
        playSfx('item-click', state.settings);
        dropTimerRef.current = setTimeout(() => {
          dropTimerRef.current = null;
          beginProcessing();
        }, 520);
        return;
      }

      beginProcessing();
    },
    [
      computeMaxBatches,
      effectiveBatchCount,
      experimentCook,
      inscribeRune,
      isBusy,
      isDirtyLocked,
      isStationLocked,
      slottedIds,
      speedMultiplier,
      state.settings,
      synthesizeApothecary,
      theme.id,
      theme.loadingMessages.length,
      theme.minRequired,
      theme.slotCount,
    ]
  );

  const dismissResult = useCallback(() => {
    const succeeded = Boolean(result && result.status !== 'no_discovery');
    if (isKitchen) {
      clearCookResult();
      if (succeeded && theme.id === 'bake') {
        notifyAction('bake:craft');
      }
    } else {
      clearApothecaryResult();
    }
  }, [clearApothecaryResult, clearCookResult, isKitchen, notifyAction, result, theme.id]);

  // In-place unified station rail tabs (Bake | Cook | Brew | Rune)
  const stationTabs = useMemo(
    () =>
      WORKSTATION_IDS.map((id) => {
        const cfg = STATION_THEMES[id];
        const locked = state.player.level < (cfg.unlockLevel || 1) && !state.devUnlocksActive;
        const stationClean = getStationCleanliness(state.workstationCleanliness, id);
        return {
          id,
          label: id === 'cauldron' ? 'Brew' : id === 'rune' ? 'Rune' : id === 'cook' ? 'Cook' : 'Bake',
          slotCount: cfg.slotCount,
          unlockLevel: cfg.unlockLevel || 1,
          locked,
          active: theme.id === id,
          accent: cfg.accent,
          cleanliness: stationClean,
          grimeTier: getGrimeTier(stationClean),
          cleanlinessTone: getCleanlinessTone(stationClean),
          tutorialTarget:
            id === 'cook'
              ? 'edge-arrow-cook'
              : id === 'cauldron'
                ? 'mode-cauldron'
                : id === 'rune'
                  ? 'edge-arrow-runes'
                  : 'workspace-tab-bake',
        };
      }),
    [state.devUnlocksActive, state.player.level, state.workstationCleanliness, theme.id]
  );

  const selectStation = useCallback(
    (targetId) => {
      if (isBusy || targetId === theme.id) return;
      // Tutorial steps 9-11 ask the player to peek at Cook/Brew/Rune, which are
      // level-locked for a new player. Clicking a locked station must still count
      // as visiting it, otherwise the tutorial soft-locks (only Skip escapes).
      const tab = stationTabs.find((t) => t.id === targetId);
      if (tab?.locked) {
        const tutorialEvent = {
          cook: 'kitchen:cook',
          cauldron: 'mode:Cauldron',
          rune: 'alchemy:runes',
        }[targetId];
        if (tutorialEvent) notifyAction(tutorialEvent);
      }
      setWorkspaceStation(targetId);
    },
    [isBusy, notifyAction, setWorkspaceStation, stationTabs, theme.id]
  );

  const scrubStation = useCallback(() => {
    if (isBusy || cleanliness >= 100) return;
    scrubWorkstation(theme.id);
  }, [cleanliness, isBusy, scrubWorkstation, theme.id]);

  const loadingMessage =
    revealing && theme.id === 'cook'
      ? 'Lifting the lid…'
      : theme.loadingMessages[messageIndex % theme.loadingMessages.length] ||
        theme.loadingMessages[0];

  // Per-workstation selectable floor backdrop (stored independently per station)
  const savedWorkstationBgs = state.settings?.workstationBgs;
  const selectedBackgroundId =
    savedWorkstationBgs?.[theme.id] ||
    DEFAULT_STATION_BACKGROUNDS[theme.id] ||
    'default';
  const selectedBackground = useMemo(
    () => getWorkstationBackground(selectedBackgroundId, theme.id),
    [selectedBackgroundId, theme.id]
  );

  const setStationBackground = useCallback(
    (bgId) => {
      playSfx('pop', state.settings);
      updateSettings({
        workstationBgs: {
          ...(state.settings?.workstationBgs || {}),
          [theme.id]: bgId,
        },
      });
    },
    [state.settings, theme.id, updateSettings]
  );

  return {
    theme,
    phase,
    isCrafting: crafting,
    isRevealing: revealing,
    isBusy,
    craftProgress,
    loadingMessage,
    slots,
    slotItems,
    slotDropKeys,
    slottedIds,
    slottedCounts,
    lastPoppedSlot,
    materials,
    filteredMaterials,
    categoryTabs,
    activeCategory,
    setActiveCategory,
    search,
    setSearch,
    addMaterial,
    removeSlot,
    clearSlots,
    canCraft,
    neededCount,
    isStationLocked,
    cleanliness,
    grimeTier,
    grimeOpacity,
    cleanlinessTone,
    speedMultiplier,
    isDirtyLocked,
    scrubStation,
    stationTabs,
    selectStation,
    outcomePreview,
    startCraft,
    result,
    dismissResult,
    backgroundOptions: WORKSTATION_BACKGROUNDS,
    selectedBackgroundId,
    selectedBackground,
    setStationBackground,
    batchCount: effectiveBatchCount,
    maxBatchCount,
    setBatchCount,
    discoveredFormulas,
    loadDiscoveredFormula,
  };
}
