import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Clock, Flame, Search, Snowflake, Sparkles, Star, X } from 'lucide-react';
import { CAULDRON_FORMULAS, RUNE_ALTAR_FORMULAS } from '../../data/apothecary';
import { GRIMOIRE_TYPES, INGREDIENT_CATALOG } from '../../data/catalog';
import { useGame } from '../../context/useGame';

function getItemMeta(id, runes = []) {
  const ing = INGREDIENT_CATALOG[id];
  if (ing) return { id, name: ing.name, icon: ing.icon };
  const rune = runes.find((r) => r.id === id);
  if (rune) return { id, name: rune.name, icon: rune.icon };
  const formulaRune = RUNE_ALTAR_FORMULAS.find((f) => f.output.id === id)?.output;
  if (formulaRune) return { id, name: formulaRune.name, icon: formulaRune.icon };
  return { id, name: id.replace(/_/g, ' '), icon: '✨' };
}

function getOwnedCount(inventory, itemId) {
  const ing = (inventory?.ingredients || []).find((i) => i.id === itemId);
  if (ing) return ing.qty || 0;
  const rune = (inventory?.runes || []).find((r) => r.id === itemId);
  if (rune) return rune.qty || 0;
  return 0;
}

export default function IndexModal({ open = true, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return <IndexModalContent onClose={onClose} />;
}

function IndexModalContent({ onClose }) {
  const { state } = useGame();
  const [activeTypeId, setActiveTypeId] = useState('patisserie');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [search, setSearch] = useState('');

  const activeType = GRIMOIRE_TYPES.find((t) => t.id === activeTypeId) || GRIMOIRE_TYPES[0];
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

  // Build "Used In" cross-link lookup for Botanica, Pantry Goods & Runes
  const usedInLookup = useMemo(() => {
    const map = {};
    const addUse = (itemId, label) => {
      if (!map[itemId]) map[itemId] = [];
      if (!map[itemId].includes(label)) map[itemId].push(label);
    };
    state.recipes.forEach((r) => {
      Object.keys(r.ingredients || {}).forEach((ingId) => addUse(ingId, `${r.emoji} ${r.name}`));
    });
    RUNE_ALTAR_FORMULAS.forEach((f) => {
      f.inputs.forEach((inpId) => addUse(inpId, `${f.output.icon} ${f.output.name}`));
    });
    return map;
  }, [state.recipes]);

  // Lookup Cauldron evolution/synthesis source if applicable
  const cauldronSourceByOutId = useMemo(() => {
    const map = {};
    CAULDRON_FORMULAS.forEach((f) => {
      const targetId = f.output.ingredientId || f.output.id;
      map[targetId] = f;
    });
    return map;
  }, []);

  const handleTypeSelect = (typeId) => {
    setActiveTypeId(typeId);
    setActiveCategory('ALL');
  };

  const query = search.trim().toLowerCase();

  // Gather items matching Type + Category + Search (100% unlocked, zero hidden gates)
  const items = useMemo(() => {
    let list = [];
    if (['patisserie', 'hearthcraft', 'cauldron_brews'].includes(activeTypeId)) {
      list = state.recipes.filter((r) => r.fantasyType === activeTypeId);
    } else if (activeTypeId === 'botanica' || activeTypeId === 'pantry_goods') {
      list = Object.values(INGREDIENT_CATALOG).filter((entry) => entry.fantasyType === activeTypeId);
    } else if (activeTypeId === 'arcane_runes') {
      list = RUNE_ALTAR_FORMULAS;
    }

    return list.filter((entry) => {
      const category = entry.fantasyCategory || '';
      if (activeCategory !== 'ALL' && category !== activeCategory) return false;
      if (!query) return true;
      const name = entry.output?.name || entry.name || '';
      const desc = entry.description || entry.note || entry.effect || '';
      return name.toLowerCase().includes(query) || desc.toLowerCase().includes(query) || category.toLowerCase().includes(query);
    });
  }, [activeTypeId, activeCategory, query, state.recipes]);

  return (
    <div
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-amber-950/45 p-3 backdrop-blur-[2px] sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] p-4 shadow-2xl sm:p-5"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#4A3525]/15 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#4A3525] bg-[#7C3AED] text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#4A3525] sm:text-xl">
                Grand Pantry Grimoire · 100% Unlocked Guide
              </h2>
              <p className="text-[11px] font-bold text-[#4A3525]/75">
                Every pastry, hearth dish, cauldron brew, herb, reagent, and arcane rune visible from Turn 1
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#4A3525]/55" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item or ingredient..."
                className="w-44 rounded-xl border-2 border-[#4A3525]/35 bg-[#F3EAD8] py-1 pl-8 pr-2 text-xs font-bold text-[#4A3525] outline-none focus:border-[#7C3AED] sm:w-56"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Index"
              className="cursor-pointer rounded-xl border-2 border-[#4A3525] bg-[#FEF3C7] p-1.5 text-[#4A3525] hover:bg-[#FDE68A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tier 1: 6 Primary Type Tabs */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {GRIMOIRE_TYPES.map((typeMeta) => {
            const active = activeTypeId === typeMeta.id;
            return (
              <button
                key={typeMeta.id}
                type="button"
                onClick={() => handleTypeSelect(typeMeta.id)}
                className={`cursor-pointer rounded-2xl border-2 px-2 py-2 text-left transition ${
                  active
                    ? 'border-[#4A3525] bg-[#8EA276] text-white shadow-sm'
                    : 'border-[#4A3525]/25 bg-[#F3EAD8] text-[#4A3525] hover:bg-[#FDE68A]/70'
                }`}
              >
                <div className="font-display text-xs font-extrabold leading-tight">{typeMeta.label}</div>
                <div className={`mt-0.5 truncate text-[10px] font-bold ${active ? 'text-white/90' : 'text-[#4A3525]/65'}`}>
                  {typeMeta.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Tier 2: 4 Category Filter Pills */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveCategory('ALL')}
            className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-extrabold transition ${
              activeCategory === 'ALL'
                ? 'border-[#4A3525] bg-[#C86D51] text-white'
                : 'border-[#4A3525]/25 bg-[#F3EAD8] text-[#4A3525] hover:bg-[#FDE68A]'
            }`}
          >
            All {activeType.label}
          </button>
          {activeType.categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-extrabold transition ${
                  active
                    ? 'border-[#4A3525] bg-[#D99B52] text-[#4A3525]'
                    : 'border-[#4A3525]/25 bg-[#F3EAD8] text-[#4A3525] hover:bg-[#FDE68A]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Daily Chef's Whim Cozy Trio Callout */}
        {state.chefsWhim && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#4A3525]/25 bg-[#FDE68A]/55 px-3 py-1.5 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5 font-bold text-[#4A3525]">
              <Sparkles className="h-3.5 w-3.5 text-[#C86D51]" />
              <span className="font-display font-extrabold">Today&apos;s Chef&apos;s Whim Cozy Trio:</span>
              {[
                state.recipes.find((r) => r.id === state.chefsWhim.patisserieId),
                state.recipes.find((r) => r.id === state.chefsWhim.hearthcraftId),
                state.recipes.find((r) => r.id === state.chefsWhim.cauldronBrewId),
              ]
                .filter(Boolean)
                .map((pick) => (
                  <span
                    key={pick.id}
                    className="rounded-full border border-[#4A3525]/30 bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-extrabold"
                  >
                    {pick.emoji} {pick.name}
                  </span>
                ))}
            </div>
            <span className="text-[10px] font-extrabold text-[#4F6D4E]">
              Serve all 3 (+25 Rep) • Pair Food + Brew (+20% Gold Tip)
            </span>
          </div>
        )}

        {/* Tier 3: Rich Item Guide Grid */}
        <div className="mt-3 grid flex-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
          {items.length === 0 && (
            <div className="col-span-full rounded-2xl border-2 border-dashed border-[#4A3525]/30 bg-[#F3EAD8] p-6 text-center text-xs font-bold text-[#4A3525]/70">
              No grimoire entries matched your search.
            </div>
          )}

          {/* Recipe Cards: Patisserie / Hearthcraft / Cauldron Brews */}
          {['patisserie', 'hearthcraft', 'cauldron_brews'].includes(activeTypeId) &&
            items.map((recipe) => {
              const firstDone = Boolean(state.firstDiscoveries?.[recipe.id]);
              const isWhim = whimIds.has(recipe.id);
              const stationLabel =
                recipe.appliance === 'oven'
                  ? 'Oven (Bake)'
                  : recipe.appliance === 'stove'
                    ? 'Stove (Cook)'
                    : recipe.appliance === 'coffee_machine'
                      ? 'Cauldron / Brewer'
                      : 'Warmer (Bake)';

              return (
                <div
                  key={recipe.id}
                  className="flex flex-col justify-between rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#F3EAD8]/75 p-3.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#4A3525]/30 bg-[#FFFBEB] text-2xl">
                          {recipe.emoji}
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-1">
                            <h3 className="font-display text-sm font-extrabold text-[#4A3525]">
                              {recipe.name}
                            </h3>
                            {isWhim && (
                              <span className="rounded-full bg-[#C86D51] px-2 py-0.5 text-[9px] font-extrabold text-white">
                                ✨ Chef&apos;s Whim
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-extrabold text-[#4F6D4E]">
                            {recipe.fantasyCategory} • {stationLabel}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                          firstDone
                            ? 'bg-emerald-100 text-[#4F6D4E]'
                            : 'border border-amber-700/40 bg-[#FDE68A] text-[#4A3525]'
                        }`}
                      >
                        {firstDone
                          ? '✔ Discovery Claimed'
                          : `First Bonus: +${recipe.firstDiscoveryGold}G +${recipe.firstDiscoveryRep}★`}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[11px] font-semibold text-[#4A3525]/80">
                      {recipe.description}
                    </p>

                    {/* Exact Ingredients with Live Stock Checkmarks */}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {Object.entries(recipe.ingredients || {}).map(([ingId, reqQty]) => {
                        const meta = getItemMeta(ingId, state.inventory.runes);
                        const owned = getOwnedCount(state.inventory, ingId);
                        const enough = owned >= reqQty;
                        return (
                          <span
                            key={ingId}
                            className={`inline-flex items-center gap-1 rounded-xl border px-2 py-0.5 text-[10px] font-extrabold ${
                              enough
                                ? 'border-emerald-700/40 bg-emerald-100/90 text-[#4F6D4E]'
                                : 'border-[#4A3525]/25 bg-[#FFFBEB] text-[#4A3525]/75'
                            }`}
                          >
                            <span>{meta.icon}</span>
                            <span>{meta.name}</span>
                            <span>
                              {enough ? '✔' : '•'} {owned}/{reqQty}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Metadata Footer */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#4A3525]/15 pt-2 text-[10px] font-extrabold text-[#4A3525]/80">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-[#C86D51]" /> {recipe.durationSec}s •{' '}
                      {recipe.unitPrice}G ({recipe.batchYield}× = {recipe.sellGold}G)
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#7C3AED]">
                      <Star className="h-3 w-3 fill-current" /> +{recipe.repPerUnit} Rep
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[9px]">
                      {recipe.storageTier === 'Refrigerator' ? (
                        <Snowflake className="h-2.5 w-2.5 text-sky-600" />
                      ) : (
                        <Flame className="h-2.5 w-2.5 text-amber-600" />
                      )}
                      {recipe.storageTier}
                    </span>
                  </div>
                  <div className="mt-1 text-[10px] font-bold text-[#4A3525]/65">
                    Obtain: {recipe.obtainHint}
                  </div>
                </div>
              );
            })}

          {/* Botanica & Pantry Goods Cards */}
          {(activeTypeId === 'botanica' || activeTypeId === 'pantry_goods') &&
            items.map((entry) => {
              const owned = getOwnedCount(state.inventory, entry.id);
              const uses = usedInLookup[entry.id] || [];
              const cauldronFormula = cauldronSourceByOutId[entry.id];

              return (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#F3EAD8]/75 p-3.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#4A3525]/30 bg-[#FFFBEB] text-2xl">
                          {entry.icon}
                        </span>
                        <div>
                          <h3 className="font-display text-sm font-extrabold text-[#4A3525]">
                            {entry.name}
                          </h3>
                          <div className="text-[10px] font-extrabold text-[#4F6D4E]">
                            {entry.fantasyCategory} • {entry.obtainFrom}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          owned > 0 ? 'bg-emerald-100 text-[#4F6D4E]' : 'bg-[#FFFBEB] text-[#4A3525]/65'
                        }`}
                      >
                        Owned: x{owned}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[11px] font-semibold text-[#4A3525]/80">{entry.note}</p>

                    {cauldronFormula && (
                      <div className="mt-2 rounded-xl border border-violet-300 bg-violet-50 px-2.5 py-1 text-[10px] font-extrabold text-violet-900">
                        Cauldron Formula:{' '}
                        {cauldronFormula.inputs
                          .map((id) => {
                            const m = getItemMeta(id, state.inventory.runes);
                            return `${m.icon} ${m.name}`;
                          })
                          .join(' + ')}
                      </div>
                    )}

                    {uses.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1">
                        <span className="text-[9px] font-extrabold uppercase text-[#4A3525]/60">
                          Used in:
                        </span>
                        {uses.slice(0, 5).map((label) => (
                          <span
                            key={label}
                            className="rounded-lg border border-[#4A3525]/20 bg-[#FFFBEB] px-1.5 py-0.5 text-[9px] font-bold text-[#4A3525]"
                          >
                            {label}
                          </span>
                        ))}
                        {uses.length > 5 && (
                          <span className="text-[9px] font-extrabold text-[#4A3525]/60">
                            +{uses.length - 5} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between border-t border-[#4A3525]/15 pt-2 text-[10px] font-extrabold text-[#4A3525]/80">
                    <span className="inline-flex items-center gap-1">
                      {entry.requiresCold ? (
                        <Snowflake className="h-3 w-3 text-sky-600" />
                      ) : (
                        <Check className="h-3 w-3 text-[#4F6D4E]" />
                      )}
                      Storage: {entry.storageTier || (entry.requiresCold ? 'Refrigerator' : 'Basket')}
                    </span>
                    <span className="text-[#4F6D4E]">{entry.obtainFrom}</span>
                  </div>
                </div>
              );
            })}

          {/* Arcane Runes 4-Slot Guide Cards */}
          {activeTypeId === 'arcane_runes' &&
            items.map((formula) => {
              const rune = formula.output;
              const owned = getOwnedCount(state.inventory, rune.id);
              const firstDone = Boolean(state.firstDiscoveries?.[rune.id]);
              const reqCounts = formula.inputs.reduce((acc, id) => {
                acc[id] = (acc[id] || 0) + 1;
                return acc;
              }, {});

              return (
                <div
                  key={formula.id}
                  className="flex flex-col justify-between rounded-2xl border-2 border-b-4 border-[#4A3525] bg-gradient-to-br from-[#F3EAD8] to-violet-100/75 p-3.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#4A3525]/35 bg-[#FFFBEB] text-2xl">
                          {rune.icon}
                        </span>
                        <div>
                          <h3 className="font-display text-sm font-extrabold text-[#4A3525]">
                            {rune.name}
                          </h3>
                          <div className="text-[10px] font-extrabold text-[#7C3AED]">
                            {formula.fantasyCategory} • Element: {formula.element}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                          firstDone
                            ? 'bg-emerald-100 text-[#4F6D4E]'
                            : 'bg-[#7C3AED] text-white'
                        }`}
                      >
                        {firstDone
                          ? `Owned: x${owned}`
                          : `First Bonus: +${formula.firstDiscoveryGold}G +${formula.firstDiscoveryRep}★`}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[11px] font-bold text-[#4A3525]/85">
                      {formula.effect}
                    </p>

                    <div className="mt-2 text-[10px] font-extrabold uppercase text-violet-900/75">
                      4-Slot Rune Altar Formula
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {Object.entries(reqCounts).map(([inpId, reqQty]) => {
                        const meta = getItemMeta(inpId, state.inventory.runes);
                        const have = getOwnedCount(state.inventory, inpId);
                        const enough = have >= reqQty;
                        return (
                          <span
                            key={inpId}
                            className={`inline-flex items-center gap-1 rounded-xl border px-2 py-0.5 text-[10px] font-extrabold ${
                              enough
                                ? 'border-emerald-700/40 bg-emerald-100/90 text-[#4F6D4E]'
                                : 'border-[#4A3525]/25 bg-[#FFFBEB] text-[#4A3525]/75'
                            }`}
                          >
                            <span>{meta.icon}</span>
                            <span>{meta.name}</span>
                            <span>
                              {enough ? '✔' : '•'} {have}/{reqQty}
                            </span>
                          </span>
                        );
                      })}
                    </div>

                    {formula.usedIn?.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1">
                        <span className="text-[9px] font-extrabold uppercase text-[#4A3525]/60">
                          Used in:
                        </span>
                        {formula.usedIn.map((targetName) => (
                          <span
                            key={targetName}
                            className="rounded-lg border border-violet-300 bg-[#FFFBEB] px-1.5 py-0.5 text-[9px] font-bold text-violet-900"
                          >
                            {targetName}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between border-t border-[#4A3525]/15 pt-2 text-[10px] font-extrabold text-[#4A3525]/75">
                    <span>Inscribed: {owned} in satchel</span>
                    <span>Station: Rune Inscription Altar (Cauldron &gt; Runes)</span>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
