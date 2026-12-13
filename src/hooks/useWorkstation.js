import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, LayoutGrid, Package, Sparkles, Sprout } from 'lucide-react';
import { CAULDRON_FORMULAS, RUNE_ALTAR_FORMULAS } from '../data/apothecary';
import { COOK_RECIPES, sortItemIds } from '../data/recipes';
import {
  DEFAULT_STATION_BACKGROUNDS,
  WORKSTATION_BACKGROUNDS,
  getStationTheme,
  getWorkstationBackground,
} from '../data/stationThemes';
import { useGame } from '../context/useGame';
import { useTutorial } from '../context/useTutorial';
import { playSfx } from '../utils/soundFx';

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
    setKitchenSubView,
    setAlchemySubView,
    updateSettings,
    pushToast,
  } = useGame();

  const {
    isActive: tutorialActive,
    currentStep: tutorialStep,
    setDynamicTarget,
    notifyAction,
  } = useTutorial();

  const [trackedStationId, setTrackedStationId] = useState(theme.id);
  const [slots, setSlots] = useState(() => Array(theme.slotCount).fill(null));
  const [lastPoppedSlot, setLastPoppedSlot] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [crafting, setCrafting] = useState(false);
  const [craftProgress, setCraftProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);

  const rafRef = useRef(null);
  const msgTimerRef = useRef(null);

  // Reset local state during render if the hook is reused across station IDs
  if (trackedStationId !== theme.id) {
    setTrackedStationId(theme.id);
    setSlots(Array(theme.slotCount).fill(null));
    setLastPoppedSlot(null);
    setActiveCategory('all');
    setSearch('');
    setCrafting(false);
    setCraftProgress(0);
    setMessageIndex(0);
  }

  // Cancel any active animation/timer cleanly on station switch or unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (msgTimerRef.current) clearInterval(msgTimerRef.current);
    };
  }, [theme.id]);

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
      if (crafting) return;
      const item = materials.find((entry) => entry.id === itemId);
      if (!item || (slottedCounts[itemId] || 0) >= item.qty) return;
      const openIndex = slots.findIndex((slot) => slot === null);
      if (openIndex < 0) return;

      playSfx('item-click', state.settings);
      setSlots((current) =>
        current.map((slot, index) => (index === openIndex ? itemId : slot))
      );
      setLastPoppedSlot({ index: openIndex, stamp: Date.now() });
    },
    [crafting, materials, slottedCounts, slots, state.settings]
  );

  const removeSlot = useCallback(
    (index) => {
      if (crafting) return;
      setSlots((current) =>
        current.map((slot, slotIndex) => (slotIndex === index ? null : slot))
      );
    },
    [crafting]
  );

  const clearSlots = useCallback(() => {
    if (crafting) return;
    setSlots(Array(theme.slotCount).fill(null));
    setLastPoppedSlot(null);
  }, [crafting, theme.slotCount]);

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
  const neededCount = Math.max(0, theme.minRequired - slottedIds.length);
  const canCraft = !crafting && !isStationLocked && slottedIds.length >= theme.minRequired;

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

      return {
        id: rawResult.id,
        status: isDiscovery ? 'discovery' : isNoDiscovery ? 'no_discovery' : 'success',
        badgeLabel: isDiscovery
          ? 'First Discovery Bonus!'
          : isNoDiscovery
            ? 'No Match'
            : 'Fresh Batch Ready!',
        categoryBadge: recipe?.fantasyCategory || null,
        name: recipe?.name || 'No Discovery',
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
    return {
      id: rawResult.id,
      status: isDiscovery ? 'discovery' : isNoDiscovery ? 'no_discovery' : 'success',
      badgeLabel: isDiscovery
        ? 'First Discovery Bonus!'
        : isNoDiscovery
          ? 'No Match'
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

  const phase = crafting ? 'crafting' : result ? 'result' : 'idle';

  const startCraft = useCallback(() => {
    if (!canCraft) return;
    const pendingItems = [...slottedIds];
    if (pendingItems.length < theme.minRequired) return;

    setCrafting(true);
    setCraftProgress(0);
    setMessageIndex(0);
    playSfx('workstation-click', state.settings);

    const durationMs = prefersReducedMotion() ? 220 : 1450;
    const startedAt = performance.now();

    if (msgTimerRef.current) clearInterval(msgTimerRef.current);
    msgTimerRef.current = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % theme.loadingMessages.length);
    }, 520);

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

      if (theme.id === 'bake' || theme.id === 'cook') {
        experimentCook(pendingItems, theme.id);
      } else if (theme.id === 'cauldron') {
        synthesizeApothecary(pendingItems);
      } else {
        inscribeRune(pendingItems);
      }

      setSlots(Array(theme.slotCount).fill(null));
      setLastPoppedSlot(null);
      setCrafting(false);
      setCraftProgress(100);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [
    canCraft,
    experimentCook,
    inscribeRune,
    slottedIds,
    state.settings,
    synthesizeApothecary,
    theme.id,
    theme.loadingMessages.length,
    theme.minRequired,
    theme.slotCount,
  ]);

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

  // Edge arrow navigation
  const isEdgeTargetLocked =
    state.player.level < (theme.edgeArrow.unlockLevel || 1) && !state.devUnlocksActive;

  const handleEdgeNavigate = useCallback(() => {
    if (crafting) return;
    const { wing, targetSubView, lockedMessage } = theme.edgeArrow;
    if (wing === 'kitchen') {
      if (isEdgeTargetLocked && lockedMessage) {
        pushToast(lockedMessage, 'amber');
        return;
      }
      setKitchenSubView(targetSubView);
    } else {
      setAlchemySubView(targetSubView);
    }
  }, [
    crafting,
    isEdgeTargetLocked,
    pushToast,
    setAlchemySubView,
    setKitchenSubView,
    theme.edgeArrow,
  ]);

  const loadingMessage =
    theme.loadingMessages[messageIndex % theme.loadingMessages.length] ||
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
    craftProgress,
    loadingMessage,
    slots,
    slotItems,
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
    outcomePreview,
    startCraft,
    result,
    dismissResult,
    isEdgeTargetLocked,
    handleEdgeNavigate,
    backgroundOptions: WORKSTATION_BACKGROUNDS,
    selectedBackgroundId,
    selectedBackground,
    setStationBackground,
  };
}
