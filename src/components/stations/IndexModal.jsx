import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  Flame,
  Lock,
  Search,
  Snowflake,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { CAULDRON_FORMULAS, RUNE_ALTAR_FORMULAS } from '../../data/apothecary';
import { GRIMOIRE_TYPES, INGREDIENT_CATALOG } from '../../data/catalog';
import { useGame } from '../../context/useGame';
import CozyModal from '../ui/CozyModal';
import CozySlidingTabs from '../ui/CozySlidingTabs';
import SleepingCritter from '../ui/SleepingCritter';
import GameArtIcon from '../assets/GameArtIcon';
import GameIcon from '../assets/GameIcon';

const createGameIcon = (name) => function IndexTypeIcon({ className }) {
  return <GameIcon name={name} className={className} />;
};

const TYPE_ICONS = {
  patisserie: createGameIcon('mode-bake'),
  hearthcraft: createGameIcon('mode-cook'),
  cauldron_brews: createGameIcon('mode-cauldron'),
  botanica: createGameIcon('mode-garden'),
  pantry_goods: createGameIcon('ingredients'),
  arcane_runes: createGameIcon('mode-runes'),
};

function getItemMeta(id, runes = []) {
  const ing = INGREDIENT_CATALOG[id];
  if (ing) {
    return {
      id,
      name: ing.name,
      icon: ing.icon,
      artType: 'ingredient',
      artId: id,
      fantasyType: ing.fantasyType,
    };
  }
  const rune = runes.find((r) => r.id === id);
  const formula = RUNE_ALTAR_FORMULAS.find((f) => f.output.id === id);
  if (rune || formula) {
    return {
      id: formula?.id || id,
      itemId: id,
      name: rune?.name || formula.output.name,
      icon: rune?.icon || formula.output.icon,
      artType: 'rune',
      artId: id,
      fantasyType: 'arcane_runes',
    };
  }
  return {
    id,
    name: id.replace(/_/g, ' '),
    artType: 'ingredient',
    artId: id,
    fantasyType: null,
  };
}

function getOwnedCount(inventory, itemId) {
  const ing = (inventory?.ingredients || []).find((i) => i.id === itemId);
  if (ing) return ing.qty || 0;
  const rune = (inventory?.runes || []).find((r) => r.id === itemId);
  if (rune) return rune.qty || 0;
  return 0;
}

function getStationLabel(appliance) {
  if (appliance === 'oven') return 'Oven · Bake';
  if (appliance === 'stove') return 'Stove · Cook';
  if (appliance === 'coffee_machine') return 'Cauldron · Brewer';
  return 'Warmer · Bake';
}

function SpecRow({ label, value, accent }) {
  return (
    <div className="cozy-ruled flex items-baseline justify-between gap-4 py-2.5 text-sm last:border-b-0">
      <span className="font-bold text-taupe">{label}</span>
      <span className={`text-right font-extrabold ${accent || 'text-espresso'}`}>{value}</span>
    </div>
  );
}

export default function IndexModal({ open = true, onClose, initialTypeId = 'patisserie' }) {
  if (!open) return null;
  return <IndexModalContent onClose={onClose} initialTypeId={initialTypeId} />;
}

function IndexModalContent({ onClose, initialTypeId }) {
  const { state, isAdmin } = useGame();
  const [activeTypeId, setActiveTypeId] = useState(initialTypeId);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [whimOnly, setWhimOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [history, setHistory] = useState([]);

  const activeType = GRIMOIRE_TYPES.find((t) => t.id === activeTypeId) || GRIMOIRE_TYPES[0];
  const isRecipeType = ['patisserie', 'hearthcraft', 'cauldron_brews'].includes(activeTypeId);

  const isRecipeEntry = (entry) => Boolean(entry && 'appliance' in entry);
  const isRuneEntry = (entry) => Boolean(entry && entry.output && entry.inputs);

  const isEntryDiscovered = (entry) => {
    if (!entry) return false;
    if (isAdmin) return true;
    if (isRecipeEntry(entry)) {
      return Boolean(state.firstDiscoveries?.[entry.id]);
    }
    if (isRuneEntry(entry)) {
      return (
        Boolean(state.firstDiscoveries?.[entry.output.id]) ||
        Boolean(state.firstDiscoveries?.[entry.id]) ||
        getOwnedCount(state.inventory, entry.output.id) > 0
      );
    }
    return (
      Boolean(state.firstDiscoveries?.[entry.id]) ||
      getOwnedCount(state.inventory, entry.id) > 0
    );
  };

  const whimIds = useMemo(
    () =>
      new Set(
        [
          state.chefsWhim?.patisserieId,
          state.chefsWhim?.hearthcraftId,
          state.chefsWhim?.cauldronBrewId,
        ].filter(Boolean)
      ),
    [state.chefsWhim]
  );

  // Cross-link lookup: which recipes or rune formulas use an ingredient/rune
  const usedInLookup = useMemo(() => {
    const map = {};
    const addUse = (itemId, target) => {
      if (!map[itemId]) map[itemId] = [];
      if (!map[itemId].some((entry) => entry.id === target.id)) {
        map[itemId].push(target);
      }
    };
    state.recipes.forEach((r) => {
      Object.keys(r.ingredients || {}).forEach((ingId) =>
        addUse(ingId, {
          id: r.id,
          name: r.name,
          icon: r.emoji,
          artType: 'recipe',
          artId: r.id,
          fantasyType: r.fantasyType,
        })
      );
    });
    RUNE_ALTAR_FORMULAS.forEach((f) => {
      f.inputs.forEach((inpId) =>
        addUse(inpId, {
          id: f.id,
          name: f.output.name,
          icon: f.output.icon,
          artType: 'rune',
          artId: f.output.id,
          fantasyType: 'arcane_runes',
        })
      );
    });
    return map;
  }, [state.recipes]);

  const cauldronSourceByOutId = useMemo(() => {
    const map = {};
    CAULDRON_FORMULAS.forEach((f) => {
      const targetId = f.output.ingredientId || f.output.id;
      map[targetId] = f;
    });
    return map;
  }, []);

  const typeTabs = useMemo(
    () =>
      GRIMOIRE_TYPES.map((typeMeta) => ({
        id: typeMeta.id,
        label: typeMeta.label,
        icon: TYPE_ICONS[typeMeta.id],
      })),
    []
  );

  const query = search.trim().toLowerCase();

  const items = useMemo(() => {
    let list = [];
    if (whimOnly) {
      list = state.recipes.filter((r) => whimIds.has(r.id));
    } else if (isRecipeType) {
      list = state.recipes.filter((r) => r.fantasyType === activeTypeId);
    } else if (activeTypeId === 'botanica' || activeTypeId === 'pantry_goods') {
      list = Object.values(INGREDIENT_CATALOG).filter((entry) => entry.fantasyType === activeTypeId);
    } else if (activeTypeId === 'arcane_runes') {
      list = RUNE_ALTAR_FORMULAS;
    }

    return list.filter((entry) => {
      const category = entry.fantasyCategory || '';
      if (!whimOnly && activeCategory !== 'ALL' && category !== activeCategory) return false;
      if (!query) return true;
      const name = entry.output?.name || entry.name || '';
      const desc = entry.description || entry.note || entry.effect || '';
      return (
        name.toLowerCase().includes(query) ||
        desc.toLowerCase().includes(query) ||
        category.toLowerCase().includes(query)
      );
    });
  }, [activeTypeId, activeCategory, whimOnly, whimIds, isRecipeType, query, state.recipes]);

  const activeEntry = useMemo(() => {
    if (items.length === 0) return null;
    return items.find((entry) => entry.id === selectedId) || items[0];
  }, [items, selectedId]);

  // Arrow-key navigation through the left index list
  useEffect(() => {
    const onKeyDown = (event) => {
      if (items.length === 0) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      const currentIdx = items.findIndex((entry) => entry.id === activeEntry?.id);
      const nextIdx =
        event.key === 'ArrowDown'
          ? (currentIdx + 1) % items.length
          : (currentIdx - 1 + items.length) % items.length;
      setSelectedId(items[nextIdx].id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [items, activeEntry]);

  const handleTypeSelect = (typeId) => {
    setWhimOnly(false);
    setActiveTypeId(typeId);
    setActiveCategory('ALL');
    setSelectedId(null);
    setHistory([]);
  };

  const jumpToEntry = (targetTypeId, targetEntryId) => {
    if (!targetTypeId || !targetEntryId) return;
    if (activeEntry) {
      setHistory((prev) => [
        ...prev.slice(-6),
        { typeId: activeTypeId, entryId: activeEntry.id, whimOnly },
      ]);
    }
    setWhimOnly(false);
    setSearch('');
    setActiveTypeId(targetTypeId);
    setActiveCategory('ALL');
    setSelectedId(targetEntryId);
  };

  const goBack = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setWhimOnly(last.whimOnly);
    setActiveTypeId(last.typeId);
    setActiveCategory('ALL');
    setSelectedId(last.entryId);
  };

  const hasActiveFilters = activeCategory !== 'ALL' || Boolean(query) || whimOnly;
  const discoveredInSection = items.filter((entry) => isEntryDiscovered(entry)).length;

  const canCraftRecipe = (recipe) =>
    Object.entries(recipe.ingredients || {}).every(
      ([ingId, reqQty]) => getOwnedCount(state.inventory, ingId) >= reqQty
    );

  const canInscribeRune = (formula) => {
    const reqs = formula.inputs.reduce((acc, id) => {
      acc[id] = (acc[id] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(reqs).every(
      ([inpId, reqQty]) => getOwnedCount(state.inventory, inpId) >= reqQty
    );
  };

  return (
    <CozyModal
      open
      onClose={onClose}
      pattern
      size="full"
      icon={<BookOpen className="h-5 w-5 text-espresso" strokeWidth={2.3} />}
      title="Pantry Index"
      className="h-[min(88vh,820px)]"
      bodyClassName="flex flex-col overflow-y-hidden! px-6 pb-6 sm:px-8 sm:pb-8"
      headerRight={
        <div className="relative w-48 shrink-0 sm:w-64">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe"
            strokeWidth={2.4}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search index…"
            aria-label="Search Pantry Index"
            className="cozy-input py-2 pl-10 pr-9 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-slot text-ink-soft hover:bg-slot-ring"
            >
              <X className="h-3 w-3" strokeWidth={2.8} />
            </button>
          )}
        </div>
      }
    >
      {/* Clean Single Navigation Bar */}
      <div className="cozy-scroll shrink-0 overflow-x-auto pt-1">
        <CozySlidingTabs
          tabs={typeTabs}
          value={whimOnly ? '' : activeTypeId}
          onChange={handleTypeSelect}
          variant="underline"
          ariaLabel="Index sections"
          className="w-max min-w-full"
        />
      </div>

      {/* Quiet Sub-Filter Strip */}
      <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filters">
          {!whimOnly && (
            <>
              <button
                type="button"
                aria-pressed={activeCategory === 'ALL'}
                onClick={() => {
                  setActiveCategory('ALL');
                  setSelectedId(null);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  activeCategory === 'ALL'
                    ? 'bg-cocoa text-cream-light'
                    : 'bg-cream-light/85 text-taupe hover:bg-cream-light hover:text-espresso'
                }`}
              >
                All
              </button>
              {activeType.categories.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setActiveCategory(cat);
                      setSelectedId(null);
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? 'bg-cocoa text-cream-light'
                        : 'bg-cream-light/85 text-taupe hover:bg-cream-light hover:text-espresso'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </>
          )}

          {state.chefsWhim && (
            <button
              type="button"
              aria-pressed={whimOnly}
              onClick={() => {
                setWhimOnly((v) => !v);
                setSelectedId(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                whimOnly
                  ? 'bg-honey text-espresso'
                  : 'bg-honey-soft/75 text-ink-soft hover:bg-honey'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-ink" />
              <span>Chef&apos;s Whim ({whimIds.size})</span>
            </button>
          )}
        </div>

        <span className="text-xs font-bold tabular-nums text-taupe">
          {discoveredInSection}/{items.length} discovered
        </span>
      </div>

      {/* Airy Master–Detail Body */}
      <div className="mt-5 flex min-h-0 flex-1 flex-col gap-6 md:flex-row">
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-[30px] bg-cream-light/80 p-10 text-center">
            <SleepingCritter className="h-28 w-36" />
            <p className="mt-3 font-display text-lg font-bold text-espresso">No matching entries</p>
            <p className="mt-1 max-w-xs text-xs font-bold text-taupe">
              Try a different word or return to all entries in this chapter.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setActiveCategory('ALL');
                  setWhimOnly(false);
                }}
                className="cozy-pill cozy-pill-soft mt-5 px-5 py-2.5 text-xs"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Left Column: Calm, Scannable Minimal List */}
            <div className="cozy-scroll flex max-h-[34vh] w-full shrink-0 flex-col gap-2 overflow-y-auto p-1 md:max-h-none md:w-[330px] lg:w-[360px]">
              {items.map((entry) => {
                const selected = activeEntry?.id === entry.id;
                const discovered = isEntryDiscovered(entry);
                const isRec = isRecipeEntry(entry);
                const isRune = isRuneEntry(entry);
                const artType = isRec
                  ? 'recipe'
                  : isRune
                    ? 'rune'
                    : 'ingredient';
                const artId = isRec ? entry.id : isRune ? entry.output.id : entry.id;
                const name = isRune ? entry.output.name : entry.name;
                const isWhim = isRec && whimIds.has(entry.id);

                let subline;
                let rightCue;

                if (!discovered) {
                  subline = `${entry.fantasyCategory} · Undiscovered`;
                  rightCue = (
                    <span title="Undiscovered" className="text-taupe/70">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                  );
                } else if (isRec) {
                  const ready = canCraftRecipe(entry);
                  subline = `${entry.fantasyCategory} · ${entry.unitPrice}G`;
                  rightCue = isWhim ? (
                    <span
                      title="Today's Chef's Whim"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-honey text-espresso"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                  ) : ready ? (
                    <span
                      title="All ingredients on hand"
                      className="h-2.5 w-2.5 rounded-full bg-sage"
                    />
                  ) : null;
                } else if (isRune) {
                  const owned = getOwnedCount(state.inventory, entry.output.id);
                  const ready = canInscribeRune(entry);
                  subline = `${entry.element} · ${entry.fantasyCategory}`;
                  rightCue =
                    owned > 0 ? (
                      <span className="text-xs font-extrabold tabular-nums text-taupe">×{owned}</span>
                    ) : ready ? (
                      <span title="Ready to inscribe" className="h-2.5 w-2.5 rounded-full bg-lilac" />
                    ) : null;
                } else {
                  const owned = getOwnedCount(state.inventory, entry.id);
                  subline = entry.fantasyCategory;
                  rightCue = (
                    <span
                      className={`text-xs font-extrabold tabular-nums ${
                        owned > 0 ? 'text-sage-deep' : 'text-taupe/70'
                      }`}
                    >
                      ×{owned}
                    </span>
                  );
                }

                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    aria-current={selected ? 'true' : undefined}
                    className={`flex w-full items-center gap-3.5 rounded-[22px] px-4 py-3 text-left transition ${
                      selected
                        ? 'bg-cream-light ring-[2.5px] ring-honey-ring'
                        : discovered
                          ? 'bg-card/85 hover:bg-cream-light'
                          : 'bg-card/55 opacity-80 hover:bg-cream-light hover:opacity-100'
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl ${
                        !discovered
                          ? 'bg-slot text-taupe'
                          : isWhim
                            ? 'bg-honey-soft'
                            : isRune
                              ? 'bg-lilac-soft'
                              : 'bg-cream'
                      }`}
                    >
                      {discovered ? (
                        <GameArtIcon type={artType} id={artId} className="h-8 w-8" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[15px] font-bold text-espresso">
                        {discovered ? name : '???'}
                      </p>
                      <p className="truncate text-xs font-semibold text-taupe">{subline}</p>
                    </div>
                    {rightCue && <div className="shrink-0 pl-1">{rightCue}</div>}
                  </button>
                );
              })}
            </div>

            {/* Right Column: Spacious Editorial Detail Page */}
            {activeEntry && (
              <article
                key={activeEntry.id}
                className="cozy-scroll min-h-0 flex-1 animate-fade-in overflow-y-auto rounded-[30px] bg-cream-light px-7 py-7 sm:px-10 sm:py-9"
              >
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={goBack}
                    className="mb-5 inline-flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-1.5 text-xs font-extrabold text-ink-soft transition hover:bg-slot"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.6} />
                    <span>Back</span>
                  </button>
                )}

                {/* ── Undiscovered Mystery Page (Regular Accounts) ── */}
                {!isEntryDiscovered(activeEntry) && (
                  <div className="mx-auto flex h-full max-w-[460px] flex-col items-center justify-center py-10 text-center">
                    <span className="flex h-20 w-20 items-center justify-center rounded-full bg-slot text-taupe">
                      <Lock className="h-8 w-8" strokeWidth={2.2} />
                    </span>
                    <p className="mt-4 text-xs font-extrabold uppercase tracking-wider text-taupe">
                      {activeEntry.fantasyCategory}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-espresso">
                      Undiscovered Entry
                    </h2>
                    <p className="mt-3 text-sm font-semibold leading-relaxed text-taupe">
                      {isRecipeEntry(activeEntry)
                        ? `Experiment at the ${getStationLabel(activeEntry.appliance)} to discover this recipe and record it in your Pantry Index.`
                        : isRuneEntry(activeEntry)
                          ? 'Combine ingredients at the Rune Inscription Altar (Cauldron > Runes) to discover this arcane rune.'
                          : `Gather from ${activeEntry.obtainFrom || 'the Garden or Woodland Market'} to record this item in your Pantry Index.`}
                    </p>
                    {(activeEntry.firstDiscoveryGold || activeEntry.firstDiscoveryRep) && (
                      <div className="mt-6 rounded-full bg-honey-soft px-4 py-2 text-xs font-extrabold text-espresso">
                        First Discovery Bonus: +{activeEntry.firstDiscoveryGold || 0}G · +{activeEntry.firstDiscoveryRep || 0} Rep
                      </div>
                    )}
                  </div>
                )}

                {/* ── Recipe Detail Page ── */}
                {isEntryDiscovered(activeEntry) && isRecipeEntry(activeEntry) && (() => {
                  const recipe = activeEntry;
                  const firstDone = Boolean(state.firstDiscoveries?.[recipe.id]);
                  const isWhim = whimIds.has(recipe.id);
                  const ingredientRows = Object.entries(recipe.ingredients || {});
                  const craftable = canCraftRecipe(recipe);

                  return (
                    <div className="mx-auto max-w-[560px]">
                      {/* Hero */}
                      <div className="flex items-center gap-5">
                        <span
                          className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-4xl ${
                            isWhim ? 'bg-honey-soft ring-2 ring-honey-ring' : 'bg-cream'
                          }`}
                        >
                          <GameArtIcon type="recipe" id={recipe.id} className="h-16 w-16" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-taupe">
                              {recipe.fantasyCategory}
                            </span>
                            {isWhim && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-honey px-2.5 py-0.5 text-[11px] font-extrabold text-espresso">
                                <Sparkles className="h-3 w-3" />
                                Chef&apos;s Whim
                              </span>
                            )}
                          </div>
                          <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-espresso sm:text-[28px]">
                            {recipe.name}
                          </h2>
                          <p className="mt-1 text-xs font-bold text-sage-deep">
                            {getStationLabel(recipe.appliance)}
                          </p>
                        </div>
                      </div>

                      {/* Description */}
                      <p className="cozy-ruled mt-6 pb-6 text-[15px] font-semibold leading-relaxed text-ink-soft">
                        {recipe.description}
                      </p>

                      {/* Ingredients */}
                      <section className="cozy-ruled py-6">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-taupe">
                            Ingredients
                          </h3>
                          {craftable && (
                            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-sage-deep">
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                              Ready to make
                            </span>
                          )}
                        </div>

                        <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
                          {ingredientRows.map(([ingId, reqQty]) => {
                            const meta = getItemMeta(ingId, state.inventory.runes);
                            const owned = getOwnedCount(state.inventory, ingId);
                            const enough = owned >= reqQty;
                            return (
                              <button
                                key={ingId}
                                type="button"
                                onClick={() => meta.fantasyType && jumpToEntry(meta.fantasyType, meta.id)}
                                title={`Inspect ${meta.name}`}
                                className={`flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-left transition ${
                                  enough
                                    ? 'bg-sage-soft/75 hover:bg-sage-soft'
                                    : 'bg-cream hover:bg-slot'
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2.5">
                                  <GameArtIcon type={meta.artType} id={meta.artId} className="h-8 w-8" />
                                  <span className="truncate text-sm font-bold text-espresso">
                                    {meta.name}
                                  </span>
                                </span>
                                <span
                                  className={`shrink-0 text-xs font-extrabold tabular-nums ${
                                    enough ? 'text-sage-deep' : 'text-taupe'
                                  }`}
                                >
                                  {owned}/{reqQty}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </section>

                      {/* Clean Specs */}
                      <section className="pt-4">
                        <SpecRow
                          label="Prep Time"
                          value={
                            <span className="inline-flex items-center gap-1.5 tabular-nums">
                              <Clock className="h-3.5 w-3.5 text-taupe" />
                              {recipe.durationSec}s
                            </span>
                          }
                        />
                        <SpecRow
                          label="Sell Value"
                          value={`${recipe.unitPrice}G each (${recipe.batchYield}× batch = ${recipe.sellGold}G)`}
                          accent="text-amber-ink"
                        />
                        <SpecRow
                          label="Reputation"
                          value={
                            <span className="inline-flex items-center gap-1">
                              <Star className="h-3.5 w-3.5 fill-honey text-amber-ink" />+{recipe.repPerUnit} Rep
                            </span>
                          }
                        />
                        <SpecRow
                          label="Storage"
                          value={
                            <span className="inline-flex items-center gap-1.5">
                              {recipe.storageTier === 'Refrigerator' ? (
                                <Snowflake className="h-3.5 w-3.5 text-sky-ink" />
                              ) : (
                                <Flame className="h-3.5 w-3.5 text-amber-ink" />
                              )}
                              {recipe.storageTier}
                            </span>
                          }
                        />
                        <SpecRow
                          label="First Discovery"
                          value={
                            firstDone
                              ? 'Claimed'
                              : `+${recipe.firstDiscoveryGold}G · +${recipe.firstDiscoveryRep} Rep`
                          }
                          accent={firstDone ? 'text-sage-deep' : 'text-amber-ink'}
                        />
                        {recipe.obtainHint && (
                          <p className="mt-5 text-xs font-semibold leading-relaxed text-taupe">
                            {recipe.obtainHint}
                          </p>
                        )}
                      </section>
                    </div>
                  );
                })()}

                {/* ── Botanica & Pantry Goods Detail Page ── */}
                {isEntryDiscovered(activeEntry) && !isRecipeEntry(activeEntry) && !isRuneEntry(activeEntry) && (() => {
                  const entry = activeEntry;
                  const owned = getOwnedCount(state.inventory, entry.id);
                  const uses = usedInLookup[entry.id] || [];
                  const cauldronFormula = cauldronSourceByOutId[entry.id];

                  return (
                    <div className="mx-auto max-w-[560px]">
                      <div className="flex items-center gap-5">
                        <span
                          className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-4xl ${
                            entry.fantasyType === 'botanica' ? 'bg-sage-soft/75' : 'bg-cream'
                          }`}
                        >
                          <GameArtIcon type="ingredient" id={entry.id} className="h-16 w-16" />
                        </span>
                        <div className="min-w-0">
                          <span className="text-xs font-extrabold uppercase tracking-wider text-taupe">
                            {entry.fantasyCategory}
                          </span>
                          <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-espresso sm:text-[28px]">
                            {entry.name}
                          </h2>
                          <p className="mt-1 text-xs font-bold text-sage-deep">
                            {owned > 0 ? `${owned} in satchel` : 'Currently out of stock'}
                          </p>
                        </div>
                      </div>

                      <p className="cozy-ruled mt-6 pb-6 text-[15px] font-semibold leading-relaxed text-ink-soft">
                        {entry.note}
                      </p>

                      {cauldronFormula && (
                        <section className="cozy-ruled py-6">
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-taupe">
                            Cauldron Synthesis
                          </h3>
                          <div className="mt-3.5 flex flex-wrap items-center gap-2">
                            {cauldronFormula.inputs.map((inpId, idx) => {
                              const meta = getItemMeta(inpId, state.inventory.runes);
                              return (
                                <button
                                  key={`${inpId}-${idx}`}
                                  type="button"
                                  onClick={() => meta.fantasyType && jumpToEntry(meta.fantasyType, meta.id)}
                                  className="inline-flex items-center gap-2 rounded-full bg-lilac-soft/75 px-3.5 py-2 text-xs font-extrabold text-espresso transition hover:bg-lilac-soft"
                                >
                                  <GameArtIcon type={meta.artType} id={meta.artId} className="h-6 w-6" />
                                  <span>{meta.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        </section>
                      )}

                      <section className={uses.length > 0 ? 'cozy-ruled py-4' : 'pt-4'}>
                        <SpecRow label="Where to Find" value={entry.obtainFrom} />
                        <SpecRow
                          label="Storage Care"
                          value={
                            <span className="inline-flex items-center gap-1.5">
                              {entry.requiresCold ? (
                                <Snowflake className="h-3.5 w-3.5 text-sky-ink" />
                              ) : (
                                <Check className="h-3.5 w-3.5 text-sage-deep" />
                              )}
                              {entry.storageTier || (entry.requiresCold ? 'Refrigerator' : 'Basket')}
                            </span>
                          }
                        />
                        <SpecRow
                          label="In Satchel"
                          value={`×${owned}`}
                          accent={owned > 0 ? 'text-sage-deep' : 'text-taupe'}
                        />
                      </section>

                      {uses.length > 0 && (
                        <section className="pt-6">
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-taupe">
                            Used In ({uses.length})
                          </h3>
                          <div className="mt-3.5 flex flex-wrap gap-2">
                            {uses.map((target) => (
                              <button
                                key={target.id}
                                type="button"
                                onClick={() => jumpToEntry(target.fantasyType, target.id)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-2 text-xs font-bold text-espresso transition hover:bg-honey-soft"
                              >
                                <GameArtIcon type={target.artType} id={target.artId} className="h-5 w-5" />
                                <span>{target.name}</span>
                              </button>
                            ))}
                          </div>
                        </section>
                      )}
                    </div>
                  );
                })()}

                {/* ── Arcane Rune Detail Page ── */}
                {isEntryDiscovered(activeEntry) && isRuneEntry(activeEntry) && (() => {
                  const formula = activeEntry;
                  const rune = formula.output;
                  const owned = getOwnedCount(state.inventory, rune.id);
                  const firstDone = Boolean(state.firstDiscoveries?.[rune.id]);
                  const reqCounts = formula.inputs.reduce((acc, id) => {
                    acc[id] = (acc[id] || 0) + 1;
                    return acc;
                  }, {});

                  return (
                    <div className="mx-auto max-w-[560px]">
                      <div className="flex items-center gap-5">
                        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-lilac-soft text-4xl">
                          <GameArtIcon type="rune" id={rune.id} className="h-16 w-16" />
                        </span>
                        <div className="min-w-0">
                          <span className="text-xs font-extrabold uppercase tracking-wider text-taupe">
                            {formula.fantasyCategory} · {formula.element}
                          </span>
                          <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-espresso sm:text-[28px]">
                            {rune.name}
                          </h2>
                          <p className="mt-1 text-xs font-bold text-taupe">
                            Rune Inscription Altar (Cauldron &gt; Runes)
                          </p>
                        </div>
                      </div>

                      <p className="cozy-ruled mt-6 pb-6 text-[15px] font-semibold leading-relaxed text-ink-soft">
                        {formula.effect}
                      </p>

                      <section className="cozy-ruled py-6">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-taupe">
                            4-Slot Altar Formula
                          </h3>
                          {canInscribeRune(formula) && (
                            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-sage-deep">
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                              Ready to inscribe
                            </span>
                          )}
                        </div>
                        <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
                          {Object.entries(reqCounts).map(([inpId, reqQty]) => {
                            const meta = getItemMeta(inpId, state.inventory.runes);
                            const have = getOwnedCount(state.inventory, inpId);
                            const enough = have >= reqQty;
                            return (
                              <button
                                key={inpId}
                                type="button"
                                onClick={() => meta.fantasyType && jumpToEntry(meta.fantasyType, meta.id)}
                                className={`flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-left transition ${
                                  enough
                                    ? 'bg-sage-soft/75 hover:bg-sage-soft'
                                    : 'bg-cream hover:bg-slot'
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2.5">
                                  <GameArtIcon type={meta.artType} id={meta.artId} className="h-8 w-8" />
                                  <span className="truncate text-sm font-bold text-espresso">
                                    {meta.name}
                                  </span>
                                </span>
                                <span
                                  className={`shrink-0 text-xs font-extrabold tabular-nums ${
                                    enough ? 'text-sage-deep' : 'text-taupe'
                                  }`}
                                >
                                  {have}/{reqQty}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </section>

                      <section className="pt-4">
                        <SpecRow label="Inscribed" value={`×${owned}`} />
                        <SpecRow
                          label="First Discovery"
                          value={
                            firstDone
                              ? 'Claimed'
                              : `+${formula.firstDiscoveryGold}G · +${formula.firstDiscoveryRep} Rep`
                          }
                          accent={firstDone ? 'text-sage-deep' : 'text-amber-ink'}
                        />
                        {formula.usedIn?.length > 0 && (
                          <div className="mt-5">
                            <h3 className="text-xs font-extrabold uppercase tracking-wider text-taupe">
                              Used In
                            </h3>
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              {formula.usedIn.map((targetName) => (
                                <span
                                  key={targetName}
                                  className="rounded-full bg-lilac-soft/75 px-3.5 py-1.5 text-xs font-bold text-espresso"
                                >
                                  {targetName}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </section>
                    </div>
                  );
                })()}
              </article>
            )}
          </>
        )}
      </div>
    </CozyModal>
  );
}
