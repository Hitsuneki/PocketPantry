import { Suspense, lazy, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus, Trash2 } from 'lucide-react';
import { useGame } from '../../context/useGame';
import { useTutorial } from '../../context/useTutorial';
import GameIcon from '../assets/GameIcon';

const IndexModal = lazy(() => import('../stations/IndexModal'));
import GameArtIcon from '../assets/GameArtIcon';
import CozyScallopedDrawer, {
  CozyDetailRow,
  CozyDrawerControls,
  CozySlot,
  CozySlotGrid,
} from '../ui/CozyScallopedDrawer';
import { playSfx } from '../../utils/soundFx';

function formatSpoilCountdown(expiresAt, now) {
  if (!expiresAt) return '';
  const secs = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

const STORAGE_LABELS = {
  fridge: 'Refrigerator',
  basket: 'Woven Basket',
  pantry: 'Pantry Crate',
  satchel: 'Satchel',
};

const SORT_OPTIONS = [
  { id: 'default', label: 'Default' },
  { id: 'qty', label: 'Quantity' },
  { id: 'name', label: 'A–Z' },
];

const createGameIcon = (name) => function InventoryGameIcon({ className }) {
  return <GameIcon name={name} className={className} />;
};

export default function BottomLeft() {
  const {
    state,
    now,
    storageInfo,
    restockIngredient,
    moveIngredientStorage,
    compostSpoiledFood,
    discardIngredient,
    setActiveMode,
    setAlchemySubView,
  } = useGame();

  const { notifyAction } = useTutorial();
  const [modal, setModal] = useState(null); // 'inventory' | 'index' | null
  const [invTab, setInvTab] = useState('ingredients');
  const [storageView, setStorageView] = useState('all');
  const [selectedKey, setSelectedKey] = useState(null);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('default');
  const [filterStockOnly, setFilterStockOnly] = useState(false);
  const [discardAmount, setDiscardAmount] = useState(1);
  const [showAmountPicker, setShowAmountPicker] = useState(false);

  const { capacities, usage } = storageInfo;
  const spoiledItems = useMemo(() => state.inventory?.spoiled || [], [state.inventory?.spoiled]);

  const drawerTabs = useMemo(
    () => [
      { id: 'ingredients', label: 'Pantry Goods', icon: createGameIcon('ingredients') },
      {
        id: 'storage',
        label: 'Pantry Storage',
        icon: createGameIcon('appliance'),
        count: spoiledItems.length > 0 ? spoiledItems.length : undefined,
      },
      { id: 'recipes', label: 'Recipes', icon: createGameIcon('recipes') },
      { id: 'seeds', label: 'Seeds', icon: createGameIcon('mode-garden') },
      { id: 'runes', label: 'Runes', icon: createGameIcon('mode-runes') },
    ],
    [spoiledItems.length]
  );

  const tabMeta = {
    ingredients: {
      title: 'Pantry Goods',
      subtitle: `${(state.inventory?.ingredients || []).filter((i) => i.qty > 0).length} stocked ingredients`,
    },
    storage: {
      title: 'Pantry Storage',
      subtitle: `${usage.totalUsed} / ${capacities.total} slots used`,
    },
    recipes: {
      title: 'Recipe Book',
      subtitle: `${(state.recipes || []).filter((r) => r.unlocked).length} unlocked recipes`,
    },
    seeds: {
      title: 'Seed Pouches',
      subtitle: `${(state.inventory?.seeds || []).reduce((acc, s) => acc + (s.qty || 0), 0)} total seeds`,
    },
    runes: {
      title: 'Arcane Runes',
      subtitle: `${(state.inventory?.runes || []).reduce((acc, r) => acc + (r.qty || 0), 0)} inscribed runes`,
    },
  }[invTab];

  // Build normalized slot items for the active category
  const slotItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matchesQuery = (name = '', note = '') =>
      !q || name.toLowerCase().includes(q) || note.toLowerCase().includes(q);

    let list = [];

    if (invTab === 'ingredients') {
      const spoiledList = spoiledItems
        .filter((sp) => matchesQuery(sp.name, 'spoiled rotten'))
        .map((sp) => ({
          key: `spoiled:${sp.id}`,
          kind: 'spoiled',
          id: sp.id,
          name: sp.name,
          icon: sp.icon,
          qty: sp.qty || 1,
          raw: sp,
        }));
      const freshList = (state.inventory?.ingredients || [])
        .filter((item) => (!filterStockOnly || (item.qty || 0) > 0) && matchesQuery(item.name, item.category))
        .map((item) => ({
          key: `ing:${item.id}`,
          kind: 'ingredient',
          id: item.id,
          name: item.name,
          icon: item.icon,
          qty: item.qty || 0,
          raw: item,
        }));
      list = [...spoiledList, ...freshList];
    } else if (invTab === 'storage') {
      const matchesStorage = (st) => {
        if (storageView === 'satchel') return !st || st === 'satchel';
        if (storageView === 'fridge') return st === 'fridge';
        if (storageView === 'dry') return st === 'basket' || st === 'pantry';
        return true;
      };
      const spoiledList = spoiledItems
        .filter((sp) => matchesStorage(sp.storage) && matchesQuery(sp.name, 'spoiled'))
        .map((sp) => ({
          key: `spoiled:${sp.id}`,
          kind: 'spoiled',
          id: sp.id,
          name: sp.name,
          icon: sp.icon,
          qty: sp.qty || 1,
          raw: sp,
        }));
      const freshList = (state.inventory?.ingredients || [])
        .filter(
          (item) =>
            (item.qty || 0) > 0 &&
            matchesStorage(item.storage) &&
            (!filterStockOnly || item.requiresCold) &&
            matchesQuery(item.name, item.storage)
        )
        .map((item) => ({
          key: `store:${item.id}`,
          kind: 'storage',
          id: item.id,
          name: item.name,
          icon: item.icon,
          qty: item.qty || 0,
          raw: item,
        }));
      list = [...spoiledList, ...freshList];
    } else if (invTab === 'recipes') {
      list = (state.recipes || [])
        .filter(
          (recipe) =>
            recipe.unlocked &&
            (!filterStockOnly || (state.cafeStock?.[recipe.id] || 0) > 0) &&
            matchesQuery(recipe.name, recipe.description)
        )
        .map((recipe) => ({
          key: `rec:${recipe.id}`,
          kind: 'recipe',
          id: recipe.id,
          name: recipe.name,
          icon: recipe.emoji,
          qty: state.cafeStock?.[recipe.id] || 0,
          raw: recipe,
        }));
    } else if (invTab === 'seeds') {
      list = (state.inventory?.seeds || [])
        .filter((seed) => (!filterStockOnly || (seed.qty || 0) > 0) && matchesQuery(seed.name, seed.note))
        .map((seed) => ({
          key: `seed:${seed.id}`,
          kind: 'seed',
          id: seed.id,
          name: seed.name,
          icon: seed.icon,
          qty: seed.qty || 0,
          raw: seed,
        }));
    } else if (invTab === 'runes') {
      list = (state.inventory?.runes || [])
        .filter((rune) => (!filterStockOnly || (rune.qty || 0) > 0) && matchesQuery(rune.name, rune.note))
        .map((rune) => ({
          key: `rune:${rune.id}`,
          kind: 'rune',
          id: rune.id,
          name: rune.name,
          icon: rune.icon,
          qty: rune.qty || 0,
          raw: rune,
        }));
    }

    if (sort === 'qty') {
      return [...list].sort((a, b) => (b.qty || 0) - (a.qty || 0));
    }
    if (sort === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [invTab, state.inventory, state.recipes, state.cafeStock, spoiledItems, storageView, search, sort, filterStockOnly]);

  const activeItem = useMemo(() => {
    if (slotItems.length === 0) return null;
    return slotItems.find((item) => item.key === selectedKey) || slotItems[0];
  }, [slotItems, selectedKey]);

  const buildSpotlight = (entry) => {
    if (!entry) return null;
    const item = entry.raw;
    const artId = entry.kind === 'spoiled' ? item.originalId : entry.id;
    const artType = entry.kind === 'spoiled' || entry.kind === 'storage' ? 'ingredient' : entry.kind;
    const art = <GameArtIcon type={artType} id={artId} className="h-16 w-16" />;

    if (entry.kind === 'spoiled') {
      return {
        id: entry.key,
        art,
        title: entry.name,
        accentColor: 'var(--color-coral)',
        accentLabel: 'Spoiled · Blocking Slots',
        subtitle: `In ${STORAGE_LABELS[item.storage] || 'Basket'} · Blocking ${item.qty} slot${item.qty > 1 ? 's' : ''}`,
        details: (
          <div>
            <CozyDetailRow label="Stored In" value={STORAGE_LABELS[item.storage] || 'Basket'} />
            <CozyDetailRow label="Slots Blocked" value={`${item.qty}`} tone="var(--color-coral)" />
            <p className="mt-2 font-semibold text-taupe">
              Compost spoiled ingredients to clear storage space for fresh harvests.
            </p>
          </div>
        ),
        actions: [
          {
            label: `Compost (${usage.spoiled})`,
            icon: <GameIcon name="utility-trash" className="h-3.5 w-3.5" />,
            variant: 'coral',
            onClick: () => compostSpoiledFood(),
          },
        ],
      };
    }

    if (entry.kind === 'ingredient' || entry.kind === 'storage') {
      const inFridge = item.storage === 'fridge';
      const freshness = item.freshness ?? 100;
      const expiringSoon = !inFridge && item.requiresCold && freshness < 35;
      const accentColor = inFridge
        ? 'var(--color-sky-ink)'
        : expiringSoon
          ? 'var(--color-coral)'
          : item.requiresCold
            ? 'var(--color-honey)'
            : 'var(--color-sage)';
      const statusText = inFridge
        ? 'Chilled · Safe'
        : item.requiresCold
          ? `${expiringSoon ? 'Expiring' : 'Fresh'} (${formatSpoilCountdown(item.expiresAt, now) || 'Fresh'})`
          : 'Shelf-Stable';

      const actions = [];
      if (entry.kind === 'ingredient') {
        actions.push({
          label: 'Restock +3 (18G)',
          icon: <Plus className="h-3.5 w-3.5" />,
          variant: 'dark',
          onClick: () => restockIngredient(item.id),
        });
        if (item.requiresCold && !inFridge && (item.qty || 0) > 0) {
          actions.push({
            label: 'Chill',
            icon: <GameIcon name="effect-cold" className="h-3.5 w-3.5" />,
            variant: 'honey',
            onClick: () => moveIngredientStorage(item.id, 'fridge'),
          });
        }
      } else {
        if (item.storage !== 'fridge') {
          actions.push({
            label: 'To Fridge',
            icon: <GameIcon name="effect-cold" className="h-3.5 w-3.5" />,
            variant: 'dark',
            onClick: () => moveIngredientStorage(item.id, 'fridge'),
          });
        }
        if (item.storage !== 'basket') {
          actions.push({
            label: 'To Basket',
            variant: 'soft',
            onClick: () => moveIngredientStorage(item.id, 'basket'),
          });
        }
        if (item.storage !== 'pantry') {
          actions.push({
            label: 'To Pantry',
            variant: 'soft',
            onClick: () => moveIngredientStorage(item.id, 'pantry'),
          });
        }
      }

      return {
        id: entry.key,
        art,
        title: item.name,
        accentColor,
        accentLabel: item.category || item.rarity || 'Pantry Ingredient',
        chips: [
          { label: STORAGE_LABELS[item.storage] || 'Satchel' },
          {
            label: statusText,
            style: inFridge
              ? { background: 'var(--color-sky-soft)', color: 'var(--color-sky-ink)' }
              : expiringSoon
                ? { background: 'var(--color-coral-soft)', color: 'var(--color-coral)' }
                : { background: 'var(--color-sage-soft)', color: 'var(--color-sage-deep)' },
          },
        ],
        details: (
          <div>
            <CozyDetailRow label="In Stock" value={`×${item.qty || 0}`} />
            <CozyDetailRow label="Stored In" value={STORAGE_LABELS[item.storage] || 'Satchel'} />
            <CozyDetailRow label="Freshness" value={statusText} />
            <CozyDetailRow
              label="Storage Care"
              value={item.requiresCold ? 'Best chilled in Fridge' : 'Dry pantry friendly'}
            />
          </div>
        ),
        actions,
      };
    }

    if (entry.kind === 'recipe') {
      const stocked = state.cafeStock?.[item.id] || 0;
      return {
        id: entry.key,
        art,
        title: item.name,
        accentColor: 'var(--color-honey)',
        accentLabel: (item.appliance || 'kitchen').replaceAll('_', ' '),
        subtitle: item.description,
        chips: [
          { label: `${item.unitPrice || 0}G / serving` },
          {
            label: stocked > 0 ? `${stocked} on display` : 'Sold out',
            style:
              stocked > 0
                ? { background: 'var(--color-sage-soft)', color: 'var(--color-sage-deep)' }
                : { background: 'var(--color-coral-soft)', color: 'var(--color-coral)' },
          },
        ],
        details: (
          <div>
            <CozyDetailRow label="Station" value={(item.appliance || 'Kitchen').replaceAll('_', ' ')} />
            <CozyDetailRow label="Menu Price" value={`${item.unitPrice || 0} Gold`} tone="var(--color-amber-ink)" />
            <CozyDetailRow label="Display Stock" value={`${stocked}`} />
            {item.ingredients?.length > 0 && (
              <p className="mt-2 font-semibold text-taupe">
                Needs: {item.ingredients.map((id) => id.replaceAll('_', ' ')).join(', ')}
              </p>
            )}
          </div>
        ),
        actions: [
          {
            label: 'Go to Kitchen',
            variant: 'dark',
            onClick: () => {
              setModal(null);
              setActiveMode('Bake');
            },
          },
        ],
      };
    }

    if (entry.kind === 'seed') {
      return {
        id: entry.key,
        art,
        title: item.name,
        accentColor: 'var(--color-sage)',
        accentLabel: 'Garden Seed',
        subtitle: item.note,
        details: (
          <div>
            <CozyDetailRow label="Pouches" value={`×${item.qty || 0}`} />
            <p className="mt-2 font-semibold text-taupe">{item.note || 'Plant in tilled garden beds.'}</p>
          </div>
        ),
        actions: [
          {
            label: 'Plant in Garden',
            icon: <GameIcon name="mode-garden" className="h-3.5 w-3.5" />,
            variant: 'dark',
            onClick: () => {
              setModal(null);
              setActiveMode('Garden');
            },
          },
        ],
      };
    }

    return {
      id: entry.key,
      art,
      title: item.name,
      accentColor: 'var(--color-lilac)',
      accentLabel: 'Arcane Rune',
      subtitle: item.note,
      details: (
        <div>
          <CozyDetailRow label="Inscribed" value={`×${item.qty || 0}`} />
          <p className="mt-2 font-semibold text-taupe">{item.note || 'Socket in the garden totem or brew in the cauldron.'}</p>
        </div>
      ),
      actions: [
        {
          label: 'Open Rune Altar',
          icon: <GameIcon name="mode-runes" className="h-3.5 w-3.5" />,
          variant: 'dark',
          onClick: () => {
            setModal(null);
            setAlchemySubView('runes');
            setActiveMode('Cauldron');
          },
        },
      ],
    };
  };

  const storageToolbar =
    invTab === 'storage' ? (
      <div className="mb-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-2xl bg-cream-light px-3 py-2 text-[11px] font-extrabold text-ink-soft">
          <span className="flex items-center gap-1.5">
            <GameIcon name="hud-pantry" className="h-3.5 w-3.5" />
            {usage.totalUsed}/{capacities.total}
          </span>
          <div className="flex items-center gap-1.5 text-[10px]">
            <span className="rounded-full bg-sky-soft px-2 py-0.5 text-sky-ink">
              Fridge {usage.fridge}/{capacities.fridge}
            </span>
            <span className="rounded-full bg-slot px-2 py-0.5 text-ink-soft">
              Dry {usage.dry}/{capacities.dry}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1">
          {[
            ['all', 'All'],
            ['satchel', `Satchel (${usage.satchel})`],
            ['fridge', `Fridge (${usage.fridge})`],
            ['dry', `Dry (${usage.dry})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStorageView(key)}
              className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold transition ${
                storageView === key
                  ? 'bg-cocoa text-cream-light'
                  : 'bg-slot text-ink-soft hover:bg-slot-ring'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {spoiledItems.length > 0 && (
          <button
            type="button"
            onClick={compostSpoiledFood}
            className="cozy-pill cozy-pill-coral w-full py-2 text-xs"
          >
            <GameIcon name="utility-trash" className="h-3.5 w-3.5" />
            <span>Compost Spoiled (Free {usage.spoiled} Slots)</span>
          </button>
        )}
      </div>
    ) : null;

  return (
    <>
      <div className="pointer-events-auto flex flex-col items-start gap-2">
        <button
          type="button"
          data-tutorial="hud-index"
          onClick={() => {
            playSfx('hud-open', state.settings);
            setModal('index');
          }}
          className="cozy-hud-btn h-10 px-4 text-xs"
        >
          <GameIcon name="hud-index" className="h-4 w-4" />
          <span className="font-display">Index</span>
        </button>

        <button
          type="button"
          data-tutorial="hud-pantry"
          onClick={() => setModal('inventory')}
          className="cozy-hud-btn relative h-auto rounded-full py-2 pl-2 pr-5"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-honey">
            <GameIcon name="hud-pantry" className="h-5 w-5" />
          </span>
          <div className="text-left">
            <div className="font-display text-sm font-bold leading-tight text-espresso">Pantry</div>
            <div className="text-[11px] font-bold text-taupe">Satchel &amp; Storage</div>
          </div>
          {spoiledItems.length > 0 && (
            <span className="cozy-badge-count" title="Spoiled items need composting">
              {spoiledItems.length}
            </span>
          )}
        </button>
      </div>

      {/* Right-Hand Scalloped Inventory & Pantry Drawer + Left Spotlight Bubble */}
      {modal === 'inventory' && (
        <CozyScallopedDrawer
          title={tabMeta.title}
          subtitle={tabMeta.subtitle}
          gold={state.player?.gold}
          onClose={() => setModal(null)}
          closeLabel="Close Pantry"
          backdrop
          tabs={drawerTabs}
          activeTab={invTab}
          onTabChange={(next) => {
            setInvTab(next);
            setSelectedKey(null);
            setFilterStockOnly(false);
            setDiscardAmount(1);
            setShowAmountPicker(false);
          }}
          toolbar={storageToolbar}
          spotlight={buildSpotlight(activeItem)}
          footer={
            <div className="space-y-2">
              {(invTab === 'ingredients' || invTab === 'storage') && (() => {
                const isDiscardable =
                  Boolean(activeItem) &&
                  (activeItem.kind === 'spoiled' ||
                    ((activeItem.kind === 'ingredient' || activeItem.kind === 'storage') &&
                      (activeItem.qty || 0) > 0));
                const isSpoiledTarget = activeItem?.kind === 'spoiled';
                const maxDiscardQty = isDiscardable ? Math.max(1, Number(activeItem.qty) || 1) : 0;
                const effectiveDiscardQty = isDiscardable
                  ? Math.min(maxDiscardQty, Math.max(1, discardAmount))
                  : 1;

                return (
                  <div className="space-y-1.5">
                    {showAmountPicker && isDiscardable && (
                      <div className="flex items-center justify-between gap-1.5 rounded-2xl bg-cream-light px-2.5 py-1.5 shadow-sm">
                        <span className="text-[11px] font-extrabold text-taupe">Amount</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={effectiveDiscardQty <= 1}
                            onClick={() => setDiscardAmount(Math.max(1, effectiveDiscardQty - 1))}
                            aria-label="Decrease throw away amount"
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-slot text-espresso transition hover:bg-slot-ring disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            max={maxDiscardQty}
                            value={effectiveDiscardQty}
                            aria-label="Throw away amount"
                            onChange={(e) => {
                              const parsed = parseInt(e.target.value, 10);
                              if (Number.isNaN(parsed)) {
                                setDiscardAmount(1);
                              } else {
                                setDiscardAmount(Math.min(maxDiscardQty, Math.max(1, parsed)));
                              }
                            }}
                            className="h-7 w-12 rounded-full bg-cream text-center text-xs font-black tabular-nums text-espresso outline-none ring-1 ring-dotted-line focus:ring-coral"
                          />
                          <button
                            type="button"
                            disabled={effectiveDiscardQty >= maxDiscardQty}
                            onClick={() =>
                              setDiscardAmount(Math.min(maxDiscardQty, effectiveDiscardQty + 1))
                            }
                            aria-label="Increase throw away amount"
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-slot text-espresso transition hover:bg-slot-ring disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={effectiveDiscardQty >= maxDiscardQty}
                            onClick={() => setDiscardAmount(maxDiscardQty)}
                            className="rounded-full bg-coral-soft px-2 py-1 text-[10px] font-extrabold text-coral transition hover:bg-coral hover:text-white disabled:opacity-40"
                          >
                            All ({maxDiscardQty})
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!isDiscardable}
                        onClick={() => {
                          if (!isDiscardable || !activeItem) return;
                          discardIngredient(activeItem.id, {
                            isSpoiled: isSpoiledTarget,
                            quantity: effectiveDiscardQty,
                          });
                          setDiscardAmount(1);
                        }}
                        title={
                          isDiscardable
                            ? `Throw away ${effectiveDiscardQty}× ${activeItem.name}`
                            : 'Select an ingredient in stock to throw away'
                        }
                        className={`cozy-pill min-w-0 flex-1 py-2.5 text-xs ${
                          isDiscardable ? 'cozy-pill-coral' : 'cozy-pill-soft opacity-60'
                        }`}
                      >
                        <Trash2 className="h-4 w-4 shrink-0" />
                        <span className="truncate">
                          {!isDiscardable
                            ? 'Throw Away'
                            : `Throw Away ×${effectiveDiscardQty} ${activeItem.name}`}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={!isDiscardable}
                        aria-expanded={showAmountPicker && isDiscardable}
                        onClick={() => setShowAmountPicker((open) => !open)}
                        title={
                          isDiscardable
                            ? `Pick amount to throw away (1–${maxDiscardQty})`
                            : 'Select an ingredient in stock to pick amount'
                        }
                        className={`cozy-pill shrink-0 px-3 py-2.5 text-xs tabular-nums ${
                          showAmountPicker && isDiscardable
                            ? 'cozy-pill-dark'
                            : isDiscardable
                              ? 'cozy-pill-soft'
                              : 'cozy-pill-soft opacity-60'
                        }`}
                      >
                        <span>×{effectiveDiscardQty}</span>
                        {showAmountPicker && isDiscardable ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronUp className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })()}
              <CozyDrawerControls
                sortOptions={SORT_OPTIONS}
                sort={sort}
                onSortChange={setSort}
                search={search}
                onSearchChange={setSearch}
                filterActive={filterStockOnly}
                onFilterClick={() => setFilterStockOnly((v) => !v)}
                filterLabel={
                  invTab === 'storage'
                    ? 'Toggle perishables only'
                    : 'Toggle in-stock items only'
                }
              />
            </div>
          }
        >
          {slotItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl bg-cream-light/80 px-4 py-8 text-center">
              <p className="font-display text-sm font-bold text-espresso">Nothing here yet</p>
              <p className="mt-1 text-xs font-bold text-taupe">
                {search || filterStockOnly
                  ? 'Try clearing your search or filter.'
                  : 'Visit the Garden or Market to gather fresh stock.'}
              </p>
            </div>
          ) : (
            <CozySlotGrid count={slotItems.length} minSlots={16} columns={4}>
              {slotItems.map((entry) => {
                const isSelected = activeItem?.key === entry.key;
                const isSpoiled = entry.kind === 'spoiled';
                const inFridge =
                  (entry.kind === 'ingredient' || entry.kind === 'storage') &&
                  entry.raw.storage === 'fridge';
                return (
                  <CozySlot
                    key={entry.key}
                    selected={isSelected}
                    onClick={() => {
                      setSelectedKey(entry.key);
                      setDiscardAmount(1);
                    }}
                    qty={entry.qty}
                    label={`${entry.name} (${entry.qty})`}
                    dim={!isSpoiled && entry.qty === 0}
                    tone={isSpoiled ? 'var(--color-coral-soft)' : undefined}
                    onRemove={isSpoiled ? () => compostSpoiledFood() : undefined}
                    removeLabel="Compost spoiled items"
                    corner={
                      inFridge ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sky-soft text-sky-ink ring-2 ring-cream">
                          <GameIcon name="effect-cold" className="h-3 w-3" />
                        </span>
                      ) : isSpoiled ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-coral text-[9px] font-black text-white ring-2 ring-cream">
                          !
                        </span>
                      ) : null
                    }
                  >
                    <GameArtIcon
                      type={entry.kind === 'spoiled' || entry.kind === 'storage' ? 'ingredient' : entry.kind}
                      id={entry.kind === 'spoiled' ? entry.raw.originalId : entry.id}
                      className="h-10 w-10"
                    />
                  </CozySlot>
                );
              })}
            </CozySlotGrid>
          )}
        </CozyScallopedDrawer>
      )}

      {modal === 'index' && (
        <Suspense fallback={null}>
          <IndexModal
            open
            onClose={() => {
              setModal(null);
              notifyAction('index:closed');
            }}
          />
        </Suspense>
      )}
    </>
  );
}
