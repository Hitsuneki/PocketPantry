import { useMemo, useState } from 'react';
import {
  Check,
  Flame,
  Sparkles,
  Sprout,
  UtensilsCrossed,
  Lock,
} from 'lucide-react';
import {
  CUSTOMIZATION_THEMES,
  FLOOR_SWATCHES,
  THEMED_PLACEABLE_ITEMS,
  WALL_SWATCHES,
} from '../../data/cafeCustomizationCatalog';
import { getApplianceAssetUrl, getFurnitureAssetUrl } from '../../data/cafeAssetManifest';
import { PLACEABLE_CATALOG } from '../../data/seedData';
import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';
import CozyScallopedDrawer, {
  CozyDetailRow,
  CozyDrawerControls,
  CozySlot,
  CozySlotGrid,
} from '../ui/CozyScallopedDrawer';

const CATEGORIES = [
  { id: 'appliances', label: 'Appliances', icon: 'customize-appliances' },
  { id: 'furniture', label: 'Furniture', icon: 'customize-furniture' },
  { id: 'structure', label: 'Structure', icon: 'customize-structure' },
  { id: 'flow_decor', label: 'Flow & Decor', icon: 'customize-pets' },
];

const createGameIcon = (name) => function CategoryGameIcon({ className }) {
  return <GameIcon name={name} className={className} />;
};

const SUBTYPES_BY_CATEGORY = {
  appliances: [
    { id: 'all', label: 'All' },
    { id: 'oven', label: 'Oven' },
    { id: 'stove', label: 'Stove' },
    { id: 'coffee_machine', label: 'Brewer' },
    { id: 'microwave', label: 'Microwave' },
  ],
  furniture: [
    { id: 'all', label: 'All' },
    { id: 'table', label: 'Tables' },
    { id: 'chair', label: 'Chairs' },
    { id: 'counter', label: 'Counters' },
    { id: 'storage', label: 'Storage' },
  ],
  structure: [
    { id: 'floors', label: 'Floors' },
    { id: 'walls', label: 'Walls' },
  ],
  flow_decor: [
    { id: 'markers', label: 'Entrance & Exit' },
    { id: 'stash_pets', label: 'Stash & Pets' },
  ],
};

const SORT_OPTIONS = [
  { id: 'default', label: 'Default' },
  { id: 'cost', label: 'Price' },
  { id: 'name', label: 'A–Z' },
];

export default function CustomizeDrawer({ onItemSelected }) {
  const {
    state,
    setSelectedTool,
    equipPet,
    applyCafeTheme,
    pushToast,
    setEntranceMarker,
    setExitMarker,
    saveGameState,
    toggleCustomize,
  } = useGame();

  const [category, setCategory] = useState('appliances');
  const [subType, setSubType] = useState('all');
  const [search, setSearch] = useState('');
  const [themeId, setThemeId] = useState('');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [sort, setSort] = useState('default');
  const [focusedId, setFocusedId] = useState(null);

  const selectedTool = state.selectedTool || {};
  const stashItems = useMemo(() => {
    const stacks = new Map();
    for (const entry of state.stash || []) {
      const stackKey = JSON.stringify([
        entry.objectType,
        entry.theme_id || null,
        entry.variant_id || null,
      ]);
      const stack = stacks.get(stackKey);
      if (stack) {
        stack.stashIds.push(entry.stashId);
        stack.stackCount += 1;
      } else {
        stacks.set(stackKey, {
          ...entry,
          stashIds: [entry.stashId],
          stackCount: 1,
        });
      }
    }
    return [...stacks.values()];
  }, [state.stash]);

  const stashCountsByKey = useMemo(() => {
    const map = {};
    for (const entry of stashItems) {
      const k = `${entry.objectType}:${entry.theme_id || ''}:${entry.variant_id || ''}`;
      map[k] = (map[k] || 0) + (entry.stackCount || 1);
      map[entry.objectType] = (map[entry.objectType] || 0) + (entry.stackCount || 1);
    }
    return map;
  }, [stashItems]);

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
    setFocusedId(null);
    const firstSub = SUBTYPES_BY_CATEGORY[nextCat]?.[0]?.id || 'all';
    setSubType(firstSub);
    if (nextCat === 'structure') {
      setSelectedTool({
        tab: firstSub === 'walls' ? 'walls' : 'floors',
        toolMode: 'place',
      });
    }
  };

  const handleSubTypeChange = (nextSub) => {
    setSubType(nextSub);
    setFocusedId(null);
    if (category === 'structure') {
      setSelectedTool({
        tab: nextSub === 'walls' ? 'walls' : 'floors',
        toolMode: 'place',
      });
    }
  };

  const gridItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matchesSearch = (name) => !q || name.toLowerCase().includes(q);
    const matchesTheme = (itemThemeId) => !themeId || itemThemeId === themeId;

    let items;

    if (category === 'structure') {
      if (ownedOnly) return [];
      if (subType === 'walls') {
        items = WALL_SWATCHES.filter((w) => matchesTheme(w.theme_id) && matchesSearch(w.name)).map(
          (w) => ({
            id: w.id,
            kind: 'wall',
            name: w.name,
            theme_id: w.theme_id,
            assetUrl: w.assetUrl,
            swatch: w,
            cost: 0,
            tab: 'walls',
          })
        );
      } else {
        items = FLOOR_SWATCHES.filter((f) => matchesTheme(f.theme_id) && matchesSearch(f.name)).map(
          (f) => ({
            id: f.id,
            kind: 'floor',
            name: f.name,
            theme_id: f.theme_id,
            assetUrl: f.assetUrl,
            swatch: f,
            cost: 0,
            tab: 'floors',
          })
        );
      }
    } else if (category === 'flow_decor') {
      if (subType === 'stash_pets') {
        const stashed = stashItems
          .filter(
            (s) =>
              matchesTheme(s.theme_id) &&
              matchesSearch(PLACEABLE_CATALOG[s.objectType]?.name || s.objectType)
          )
          .map((s) => ({
            id: s.stashId,
            kind: 'stash',
            stashId: s.stashId,
            name: PLACEABLE_CATALOG[s.objectType]?.name || s.objectType,
            baseType: s.objectType,
            theme_id: s.theme_id || 'cozy_cartoon',
            variant_id: s.variant_id,
            assetUrl:
              getApplianceAssetUrl(s.objectType, s.theme_id, 'S', s.variant_id) ||
              getFurnitureAssetUrl(s.objectType, s.theme_id, 'S', s.variant_id),
            ownedQty: s.stackCount,
            stashIds: s.stashIds,
            cost: 0,
            level: s.applianceState?.level,
            tab: 'stash',
          }));
        if (ownedOnly) {
          items = stashed;
        } else {
          const pets = (state.pets || [])
            .filter((p) => matchesSearch(p.name))
            .map((p) => ({
              id: `pet_${p.id}`,
              kind: 'pet',
              petId: p.id,
              name: p.name,
              bonusLabel: p.bonusLabel,
              unlocked: p.unlocked,
              equipped: state.equippedPetId === p.id,
              cost: p.cost || 0,
            }));
          items = [...stashed, ...pets];
        }
      } else {
        const markers = [
          {
            id: 'entrance_tile',
            kind: 'marker',
            baseType: 'entrance_tile',
            name: 'Entrance Mat',
            badgeText: state.entrancePos
              ? `Row ${state.entrancePos.row + 1}, Col ${state.entrancePos.col + 1}`
              : 'Unplaced',
            cost: 0,
            tab: 'markers',
          },
          {
            id: 'exit_tile',
            kind: 'marker',
            baseType: 'exit_tile',
            name: 'Exit Mat',
            badgeText: state.exitPos
              ? `Row ${state.exitPos.row + 1}, Col ${state.exitPos.col + 1}`
              : 'Unplaced',
            cost: 0,
            tab: 'markers',
          },
          {
            id: 'decor',
            kind: 'placeable',
            baseType: 'decor',
            name: PLACEABLE_CATALOG.decor?.name || 'Potted Herb',
            theme_id: 'cozy_cartoon',
            variant_id: 'decor',
            cost: PLACEABLE_CATALOG.decor?.cost || 30,
            tab: 'furniture',
          },
        ];
        items = markers.filter((m) => matchesSearch(m.name) && (!ownedOnly || m.kind === 'marker'));
      }
    } else {
      const allowedBases =
        category === 'appliances'
          ? ['oven', 'stove', 'coffee_machine', 'microwave']
          : ['table', 'chair', 'counter', 'refrigerator', 'woven_basket', 'pantry_crate'];

      const storageBases = ['refrigerator', 'woven_basket', 'pantry_crate'];

      items = THEMED_PLACEABLE_ITEMS.filter((item) => {
        if (!allowedBases.includes(item.baseType)) return false;
        if (category === 'appliances' && subType !== 'all' && item.baseType !== subType) return false;
        if (category === 'furniture') {
          if (subType === 'storage' && !storageBases.includes(item.baseType)) return false;
          if (['table', 'chair', 'counter'].includes(subType) && item.baseType !== subType) return false;
        }
        if (!matchesTheme(item.theme_id) || !matchesSearch(item.name)) return false;

        const specificCount =
          stashCountsByKey[`${item.baseType}:${item.theme_id || ''}:${item.variant_id || ''}`] || 0;
        if (ownedOnly && specificCount === 0) return false;
        return true;
      }).map((item) => {
        const specificCount =
          stashCountsByKey[`${item.baseType}:${item.theme_id || ''}:${item.variant_id || ''}`] || 0;
        return {
          id: item.id,
          kind: 'placeable',
          name: item.name,
          baseType: item.baseType,
          theme_id: item.theme_id,
          variant_id: item.variant_id,
          cost: PLACEABLE_CATALOG[item.baseType]?.cost || 45,
          ownedQty: specificCount,
          assetUrl:
            getApplianceAssetUrl(item.baseType, item.theme_id, 'S', item.variant_id) ||
            getFurnitureAssetUrl(item.baseType, item.theme_id, 'S', item.variant_id),
          tab: item.category || (category === 'appliances' ? 'appliances' : 'furniture'),
        };
      });
    }

    if (sort === 'cost') return [...items].sort((a, b) => (a.cost || 0) - (b.cost || 0));
    if (sort === 'name') return [...items].sort((a, b) => a.name.localeCompare(b.name));
    return items;
  }, [
    category,
    subType,
    search,
    themeId,
    ownedOnly,
    sort,
    stashItems,
    state.pets,
    state.equippedPetId,
    state.entrancePos,
    state.exitPos,
    stashCountsByKey,
  ]);

  const isItemActive = (item) =>
    (item.kind === 'stash' && selectedTool.tab === 'stash' && item.stashIds.includes(selectedTool.stashId)) ||
    (item.kind === 'marker' && selectedTool.tab === 'markers' && selectedTool.itemId === item.id) ||
    ((item.kind === 'floor' || item.kind === 'wall') && selectedTool.itemId === item.id) ||
    (item.kind === 'placeable' && selectedTool.itemId === item.id && selectedTool.tab !== 'stash') ||
    (item.kind === 'pet' && focusedId === item.id);

  const handleSelectItem = (item) => {
    const requiredLevel = item.baseType === 'stove' ? 5 : item.baseType === 'microwave' ? 10 : 0;
    if (requiredLevel > state.player.level && !state.devUnlocksActive) {
      pushToast(`${item.baseType === 'stove' ? 'Stove' : 'Microwave'} unlocks at level ${requiredLevel}.`, 'amber');
      return;
    }
    onItemSelected?.();
    setFocusedId(item.id);
    if (item.kind === 'pet') {
      equipPet(item.petId);
      return;
    }
    if (item.kind === 'stash') {
      setSelectedTool({
        tab: 'stash',
        stashId: item.stashId,
        baseType: item.baseType,
        theme_id: item.theme_id,
        variant_id: item.variant_id,
        facing: item.facing || 'S',
        toolMode: 'place',
      });
      return;
    }
    if (item.kind === 'marker') {
      setSelectedTool({
        tab: 'markers',
        itemId: item.id,
        baseType: item.baseType,
        toolMode: 'place',
        facing: 'S',
      });
      return;
    }
    if (item.kind === 'floor' || item.kind === 'wall') {
      setSelectedTool({
        tab: item.tab,
        itemId: item.id,
        theme_id: item.theme_id,
        activeThemeId: item.theme_id || selectedTool.activeThemeId,
        toolMode: 'place',
      });
      return;
    }
    setSelectedTool({
      tab: item.tab,
      itemId: item.id,
      baseType: item.baseType,
      theme_id: item.theme_id,
      variant_id: item.variant_id,
      activeThemeId: item.theme_id || selectedTool.activeThemeId,
      toolMode: 'place',
    });
  };

  const exitCustomization = () => {
    saveGameState()
      .then(() => toggleCustomize(false))
      .catch((error) => {
        pushToast(error.message || 'Could not save your café layout.', 'rose');
        toggleCustomize(false);
      });
  };

  const renderItemArt = (item, large = false) => {
    if (item.kind === 'marker') {
      return (
        <span
          className={`flex items-center justify-center rounded-full font-display font-extrabold text-cream-light ${
            large ? 'h-16 w-16 text-lg' : 'h-10 w-10 text-[11px]'
          } ${item.id === 'entrance_tile' ? 'bg-sage-deep' : 'bg-coral'}`}
        >
          {item.id === 'entrance_tile' ? 'IN' : 'OUT'}
        </span>
      );
    }
    if (item.kind === 'pet') {
      return <GameIcon name="customize-pets" className={large ? 'h-14 w-14' : 'h-7 w-7'} />;
    }
    if (item.assetUrl) {
      return (
        <img
          src={item.assetUrl}
          alt=""
          draggable="false"
          className={large ? 'h-20 w-20 object-contain' : 'h-10 w-10 object-contain'}
        />
      );
    }
    if (item.swatch) {
      return (
        <span
          className={`${large ? 'h-16 w-16' : 'h-9 w-9'} rounded-full ring-2 ring-slot-ring`}
          style={{
            background:
              item.kind === 'floor'
                ? `linear-gradient(135deg, ${item.swatch.light}, ${item.swatch.mid})`
                : `linear-gradient(180deg, ${item.swatch.top} 55%, ${item.swatch.bottom} 55%)`,
          }}
        />
      );
    }
    if (item.baseType === 'stove') {
      return <Flame className={`${large ? 'h-12 w-12' : 'h-7 w-7'} text-amber-ink`} strokeWidth={2.2} />;
    }
    if (item.baseType === 'decor') {
      return <Sprout className={`${large ? 'h-12 w-12' : 'h-7 w-7'} text-sage-deep`} strokeWidth={2.2} />;
    }
    return <UtensilsCrossed className={`${large ? 'h-12 w-12' : 'h-7 w-7'} text-ink-soft`} strokeWidth={2.2} />;
  };

  const selectedItem = useMemo(() => {
    if (!focusedId) {
      return gridItems.find((item) => isItemActive(item)) || null;
    }
    return gridItems.find((item) => item.id === focusedId) || gridItems.find((item) => isItemActive(item)) || null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridItems, focusedId, selectedTool.itemId, selectedTool.stashId, selectedTool.tab]);

  const buildSpotlight = (item) => {
    if (!item) return null;
    const themeName =
      CUSTOMIZATION_THEMES.find((t) => t.id === item.theme_id)?.name || 'Classic Cozy';
    const isActiveBrush = isItemActive(item);

    const actions = [];
    if (item.kind === 'pet') {
      actions.push({
        label: item.equipped ? 'Roaming Café' : item.unlocked ? 'Equip Pet' : `Adopt (${item.cost}G)`,
        variant: item.equipped ? 'soft' : 'honey',
        disabled: item.equipped,
        onClick: () => equipPet(item.petId),
      });
    } else {
      actions.push({
        label: isActiveBrush ? 'Click Floor to Place' : 'Select Brush',
        variant: isActiveBrush ? 'honey' : 'dark',
        onClick: () => handleSelectItem(item),
      });
    }

    return {
      id: item.id,
      art: renderItemArt(item, true),
      title: item.name,
      accentColor:
        item.kind === 'stash'
          ? 'var(--color-sage)'
          : item.kind === 'marker'
            ? 'var(--color-coral)'
            : 'var(--color-honey)',
      accentLabel:
        item.kind === 'pet'
          ? item.bonusLabel || 'Café Companion'
          : item.kind === 'marker'
            ? item.badgeText
            : themeName,
      chips: [
        ...(item.ownedQty > 0
          ? [{ label: `In Stash ×${item.ownedQty}`, style: { background: 'var(--color-sage-soft)', color: 'var(--color-sage-deep)' } }]
          : item.cost > 0
            ? [{ label: `${item.cost} Gold`, style: { background: 'var(--color-honey-soft)', color: 'var(--color-espresso)' } }]
            : [{ label: 'Free to Paint' }]),
        ...(item.level ? [{ label: `Lv.${item.level}` }] : []),
      ],
      details: (
        <div>
          <CozyDetailRow label="Theme" value={themeName} />
          <CozyDetailRow
            label="Cost"
            value={item.ownedQty > 0 ? 'Free (From Stash)' : item.cost > 0 ? `${item.cost} Gold` : 'Free'}
            tone={item.cost > 0 && !item.ownedQty ? 'var(--color-amber-ink)' : undefined}
          />
          {item.baseType && (
            <CozyDetailRow label="Type" value={item.baseType.replaceAll('_', ' ')} />
          )}
          <p className="mt-2 font-semibold text-taupe">
            {item.kind === 'wall'
              ? 'Click or drag along back wall panels to paint.'
              : item.kind === 'floor'
                ? 'Click or drag across tiles to paint flooring.'
                : 'Click an open tile to place. Press R to rotate.'}
          </p>
        </div>
      ),
      actions,
    };
  };

  if (!state.customizeOpen) return null;

  const activeCategoryMeta = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];
  const drawerTabs = CATEGORIES.map((c) => ({
    ...c,
    icon: createGameIcon(c.icon),
    count: c.id === 'flow_decor' && stashItems.length > 0 ? stashItems.length : undefined,
  }));

  const toolbar = (
    <div className="mb-2.5 space-y-2">
      {/* Contextual Sub-Type Pills */}
      <div className="flex flex-wrap gap-1">
        {(SUBTYPES_BY_CATEGORY[category] || []).map((sub) => {
          const active = subType === sub.id;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => handleSubTypeChange(sub.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                active
                  ? 'bg-cocoa text-cream-light'
                  : 'bg-slot text-ink-soft hover:bg-slot-ring'
              }`}
            >
              {sub.label}
            </button>
          );
        })}
      </div>

      {/* Theme Selector Pill */}
      <div className="flex items-center gap-2">
        <select
          value={themeId}
          onChange={(e) => setThemeId(e.target.value)}
          aria-label="Filter by theme"
          className="cozy-input h-9 flex-1 cursor-pointer py-0 pl-3.5 pr-7 text-xs"
        >
          <option value="">Owned Themes</option>
          {CUSTOMIZATION_THEMES.filter((t) => (state.unlockedThemes || ['cozy_cartoon']).includes(t.id)).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        {ownedOnly && (
          <span className="cozy-chip bg-sage-soft text-sage-deep">Owned</span>
        )}
      </div>

      {/* Quick Theme Preset Apply */}
      {themeId && (
        <button
          type="button"
          onClick={() => {
            applyCafeTheme(themeId);
            const tName = CUSTOMIZATION_THEMES.find((t) => t.id === themeId)?.name || themeId;
            pushToast(`Applied ${tName} set to Café!`, 'emerald');
          }}
          className="cozy-pill cozy-pill-honey w-full py-2 text-xs"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Apply Whole Theme Preset</span>
        </button>
      )}

      {/* Entrance & Exit Quick Clear Strip */}
      {category === 'flow_decor' && subType === 'markers' && (
        <div className="flex gap-1.5">
          <button
            type="button"
            disabled={!state.entrancePos}
            onClick={() => setEntranceMarker(null)}
            className="cozy-pill cozy-pill-soft flex-1 py-1.5 text-[11px]"
          >
            Clear Entrance
          </button>
          <button
            type="button"
            disabled={!state.exitPos}
            onClick={() => setExitMarker(null)}
            className="cozy-pill cozy-pill-soft flex-1 py-1.5 text-[11px]"
          >
            Clear Exit
          </button>
        </div>
      )}
    </div>
  );

  return (
    <CozyScallopedDrawer
      title={activeCategoryMeta.label}
      subtitle={`${gridItems.length} option${gridItems.length === 1 ? '' : 's'} · press R to spin`}
      gold={state.player?.gold}
      onClose={exitCustomization}
      closeLabel="Save and exit Customize"
      escToClose={false}
      ariaLabel="Customization Catalog Drawer"
      tabs={drawerTabs}
      activeTab={category}
      onTabChange={handleCategoryChange}
      toolbar={toolbar}
      spotlight={buildSpotlight(selectedItem)}
      footer={
        <CozyDrawerControls
          sortOptions={SORT_OPTIONS}
          sort={sort}
          onSortChange={setSort}
          search={search}
          onSearchChange={setSearch}
          filterActive={ownedOnly}
          onFilterClick={() => setOwnedOnly((v) => !v)}
          filterLabel="Filter stashed / owned items only"
        />
      }
    >
      {gridItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl bg-cream-light/80 px-4 py-8 text-center">
          <p className="font-display text-sm font-bold text-espresso">No matching pieces</p>
          <p className="mt-1 text-xs font-bold text-taupe">
            {ownedOnly
              ? 'No stashed items match this filter. Tap the funnel to browse the full catalog.'
              : 'Try clearing your search or switching themes.'}
          </p>
        </div>
      ) : (
        <CozySlotGrid count={gridItems.length} minSlots={16} columns={4}>
          {gridItems.map((item) => {
            const active = isItemActive(item);
            const requiredLevel = item.baseType === 'stove' ? 5 : item.baseType === 'microwave' ? 10 : 0;
            const isLocked = requiredLevel > state.player.level && !state.devUnlocksActive;
            return (
              <CozySlot
                key={item.id}
                selected={active}
                onClick={() => isLocked ? pushToast(`${item.baseType === 'stove' ? 'Stove' : 'Microwave'} unlocks at level ${requiredLevel}.`, 'amber') : handleSelectItem(item)}
                label={item.name}
                qty={item.ownedQty > 0 ? item.ownedQty : undefined}
                corner={
                  isLocked ? (
                    <span className="rounded-full bg-[#3E3126] px-1.5 py-0.5 text-[9px] font-black text-[#FAF6EC]">Lv.{requiredLevel} <Lock className="inline h-2.5 w-2.5" /></span>
                  ) : item.kind === 'pet' ? (
                    <span className="rounded-full bg-cream-light px-1.5 py-0.5 text-[9px] font-black text-sage-deep ring-2 ring-cream">
                      {item.equipped ? (
                        <Check className="inline h-2.5 w-2.5" strokeWidth={3} />
                      ) : item.unlocked ? (
                        'Pet'
                      ) : (
                        `${item.cost}G`
                      )}
                    </span>
                  ) : item.cost > 0 && !item.ownedQty ? (
                    <span className="rounded-full bg-honey px-1.5 py-0.5 text-[9px] font-black text-espresso ring-2 ring-cream">
                      {item.cost}G
                    </span>
                  ) : null
                }
              >
                {renderItemArt(item, false)}
              </CozySlot>
            );
          })}
        </CozySlotGrid>
      )}
    </CozyScallopedDrawer>
  );
}
