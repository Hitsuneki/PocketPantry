import { useMemo, useState } from 'react';
import {
  Armchair,
  Check,
  Compass,
  Flame,
  Paintbrush,
  Search,
  Sparkles,
  X,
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

const CATEGORIES = [
  { id: 'appliances', label: 'Appliances', Icon: Flame },
  { id: 'furniture', label: 'Furniture', Icon: Armchair },
  { id: 'structure', label: 'Structure', Icon: Paintbrush },
  { id: 'flow_decor', label: 'Flow & Decor', Icon: Compass },
];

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

function shortLabel(name = '') {
  return name
    .replace(/^Cozy Cartoon\s+/i, '')
    .replace(/^Custom\s+/i, '')
    .toUpperCase();
}

export default function CustomizeDrawer() {
  const { state, setSelectedTool, equipPet, applyCafeTheme, pushToast, setEntranceMarker, setExitMarker } =
    useGame();

  const [category, setCategory] = useState('appliances');
  const [subType, setSubType] = useState('all');
  const [search, setSearch] = useState('');
  const [themeId, setThemeId] = useState('');
  const [ownedOnly, setOwnedOnly] = useState(false);

  const selectedTool = state.selectedTool || {};
  const stashItems = useMemo(() => state.stash || [], [state.stash]);

  const stashCountsByKey = useMemo(() => {
    const map = {};
    for (const entry of stashItems) {
      const k = `${entry.objectType}:${entry.theme_id || ''}:${entry.variant_id || ''}`;
      map[k] = (map[k] || 0) + 1;
      map[entry.objectType] = (map[entry.objectType] || 0) + 1;
    }
    return map;
  }, [stashItems]);

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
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

    if (category === 'structure') {
      if (ownedOnly) return [];
      if (subType === 'walls') {
        return WALL_SWATCHES.filter((w) => matchesTheme(w.theme_id) && matchesSearch(w.name)).map(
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
      }
      return FLOOR_SWATCHES.filter((f) => matchesTheme(f.theme_id) && matchesSearch(f.name)).map(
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

    if (category === 'flow_decor') {
      if (subType === 'stash_pets') {
        const stashed = stashItems
          .filter((s) => matchesTheme(s.theme_id) && matchesSearch(PLACEABLE_CATALOG[s.objectType]?.name || s.objectType))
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
            ownedQty: 1,
            cost: 0,
            level: s.applianceState?.level,
            tab: 'stash',
          }));
        if (ownedOnly) return stashed;
        const pets = (state.pets || [])
          .filter((p) => matchesSearch(p.name))
          .map((p) => ({
            id: `pet_${p.id}`,
            kind: 'pet',
            petId: p.id,
            name: p.name,
            unlocked: p.unlocked,
            equipped: state.equippedPetId === p.id,
            cost: p.cost || 0,
          }));
        return [...stashed, ...pets];
      }

      // Entrance & Exit + Decor
      const markers = [
        {
          id: 'entrance_tile',
          kind: 'marker',
          baseType: 'entrance_tile',
          name: 'Entrance Mat',
          badgeText: state.entrancePos ? `(${state.entrancePos.row + 1},${state.entrancePos.col + 1})` : 'Unplaced',
          cost: 0,
          tab: 'markers',
        },
        {
          id: 'exit_tile',
          kind: 'marker',
          baseType: 'exit_tile',
          name: 'Exit Mat',
          badgeText: state.exitPos ? `(${state.exitPos.row + 1},${state.exitPos.col + 1})` : 'Unplaced',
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
      return markers.filter((m) => matchesSearch(m.name) && (!ownedOnly || m.kind === 'marker'));
    }

    // Appliances or Furniture
    const allowedBases =
      category === 'appliances'
        ? ['oven', 'stove', 'coffee_machine', 'microwave']
        : ['table', 'chair', 'counter', 'refrigerator', 'woven_basket', 'pantry_crate'];

    const storageBases = ['refrigerator', 'woven_basket', 'pantry_crate'];

    return THEMED_PLACEABLE_ITEMS.filter((item) => {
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
  }, [category, subType, search, themeId, ownedOnly, stashItems, state.pets, state.equippedPetId, state.entrancePos, state.exitPos, stashCountsByKey]);

  const handleSelectItem = (item) => {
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
        facing: 'S',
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

  if (!state.customizeOpen) return null;

  return (
    <aside
      aria-label="Customization Catalog Drawer"
      className="pointer-events-auto fixed bottom-3 left-3 top-3 z-30 flex w-[340px] max-w-[calc(100vw-1.5rem)] flex-col rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 p-3 shadow-2xl backdrop-blur-sm"
    >
      {/* Row 1: 4 Primary Category Icon Tabs */}
      <div className="grid grid-cols-4 gap-1.5">
        {CATEGORIES.map(({ id, label, Icon }) => {
          const active = category === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleCategoryChange(id)}
              className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-b-4 px-1 py-2 text-center transition ${
                active
                  ? 'border-[#4A3525] bg-[#8EA276] text-white shadow-sm'
                  : 'border-[#4A3525]/25 bg-[#F3EAD8] text-[#4A3525] hover:bg-[#FDE68A]/70'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="font-display text-[10px] font-extrabold leading-tight">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Row 2: Contextual Sub-Type Pills */}
      <div className="mt-2 flex flex-wrap gap-1">
        {(SUBTYPES_BY_CATEGORY[category] || []).map((sub) => {
          const active = subType === sub.id;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => handleSubTypeChange(sub.id)}
              className={`cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-extrabold transition ${
                active
                  ? 'border-[#4A3525] bg-[#C86D51] text-white'
                  : 'border-[#4A3525]/25 bg-[#F3EAD8] text-[#4A3525] hover:bg-[#FDE68A]'
              }`}
            >
              {sub.label}
            </button>
          );
        })}
      </div>

      {/* Row 3: Full-Width Search Input */}
      <div className="relative mt-2">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#4A3525]/55" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search items by name..."
          className="w-full rounded-xl border-2 border-[#4A3525]/30 bg-[#F3EAD8] py-1.5 pl-8 pr-7 text-xs font-bold text-[#4A3525] outline-none focus:border-[#4F6D4E]"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-[#4A3525]/70 hover:bg-[#FDE68A]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Row 4: Theme Dropdown (~65%) + Owned Checkbox (~35%) */}
      <div className="mt-2 flex items-center gap-2">
        <select
          value={themeId}
          onChange={(e) => setThemeId(e.target.value)}
          aria-label="Filter by theme"
          className="min-w-0 flex-1 cursor-pointer rounded-xl border-2 border-[#4A3525]/35 bg-[#F3EAD8] px-2 py-1.5 text-[11px] font-extrabold text-[#4A3525] outline-none focus:border-[#4F6D4E]"
        >
          <option value="">All Themes (8)</option>
          {CUSTOMIZATION_THEMES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#4A3525]/35 bg-[#F3EAD8] px-2.5 py-1.5 text-[11px] font-extrabold text-[#4A3525] hover:bg-[#FDE68A]/60">
          <input
            type="checkbox"
            checked={ownedOnly}
            onChange={(e) => setOwnedOnly(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#4F6D4E]"
          />
          <span>Owned</span>
        </label>
      </div>

      {/* Optional Quick Theme Apply strip when filtering a specific theme */}
      {themeId && (
        <button
          type="button"
          onClick={() => {
            applyCafeTheme(themeId);
            const tName = CUSTOMIZATION_THEMES.find((t) => t.id === themeId)?.name || themeId;
            pushToast(`Applied ${tName} set to Café!`, 'emerald');
          }}
          className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#4A3525] bg-[#D99B52] py-1 text-[11px] font-extrabold text-[#4A3525] hover:bg-amber-400"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Apply Whole Theme Preset</span>
        </button>
      )}

      {/* Entrance & Exit Quick Clear Strip when in Flow & Decor -> Markers */}
      {category === 'flow_decor' && subType === 'markers' && (
        <div className="mt-2 flex gap-1.5">
          <button
            type="button"
            disabled={!state.entrancePos}
            onClick={() => setEntranceMarker(null)}
            className="flex-1 cursor-pointer rounded-xl border border-[#4A3525]/30 bg-[#F3EAD8] py-1 text-[10px] font-extrabold text-[#4A3525] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Clear Entrance
          </button>
          <button
            type="button"
            disabled={!state.exitPos}
            onClick={() => setExitMarker(null)}
            className="flex-1 cursor-pointer rounded-xl border border-[#4A3525]/30 bg-[#F3EAD8] py-1 text-[10px] font-extrabold text-[#4A3525] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Clear Exit
          </button>
        </div>
      )}

      {/* Main Body: 4-Column Scrollable Square Grid */}
      <div className="cozy-scroll mt-2.5 grid flex-1 auto-rows-max grid-cols-4 gap-2 overflow-y-auto pr-1">
        {gridItems.length === 0 ? (
          <div className="col-span-4 rounded-2xl border-2 border-dashed border-[#4A3525]/25 bg-[#F3EAD8]/70 p-4 text-center text-[11px] font-bold text-[#4A3525]/65">
            {ownedOnly
              ? 'No stashed items match your filter. Uncheck Owned to browse catalog.'
              : 'No items matched your search.'}
          </div>
        ) : (
          gridItems.map((item) => {
            const active =
              (item.kind === 'stash' && selectedTool.tab === 'stash' && selectedTool.stashId === item.stashId) ||
              (item.kind === 'marker' && selectedTool.tab === 'markers' && selectedTool.itemId === item.id) ||
              ((item.kind === 'floor' || item.kind === 'wall') && selectedTool.itemId === item.id) ||
              (item.kind === 'placeable' && selectedTool.itemId === item.id && selectedTool.tab !== 'stash');

            return (
              <button
                key={item.id}
                type="button"
                title={item.name}
                onClick={() => handleSelectItem(item)}
                className={`relative flex aspect-square cursor-pointer flex-col items-center justify-between rounded-2xl border-2 p-1.5 text-center transition ${
                  active
                    ? 'border-[#4F6D4E] bg-[#D1FAE5] ring-2 ring-[#4F6D4E]'
                    : 'border-[#4A3525]/30 bg-[#F3EAD8] hover:border-[#4A3525] hover:bg-[#FDE68A]/70'
                }`}
              >
                {/* Sprite / Swatch Thumbnail */}
                <div className="flex flex-1 items-center justify-center overflow-hidden">
                  {item.kind === 'marker' ? (
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#4A3525] text-[10px] font-extrabold text-white ${
                        item.id === 'entrance_tile' ? 'bg-[#4F6D4E]' : 'bg-[#C86D51]'
                      }`}
                    >
                      {item.id === 'entrance_tile' ? 'IN' : 'OUT'}
                    </span>
                  ) : item.kind === 'pet' ? (
                    <GameIcon name="pet" className="h-6 w-6 text-[#4A3525]" />
                  ) : item.assetUrl ? (
                    <img
                      src={item.assetUrl}
                      alt=""
                      draggable="false"
                      className="h-9 w-9 object-contain"
                    />
                  ) : item.swatch ? (
                    <span
                      className="h-8 w-8 rounded-lg border border-[#4A3525]/50"
                      style={{
                        background:
                          item.kind === 'floor'
                            ? `linear-gradient(135deg, ${item.swatch.light}, ${item.swatch.mid})`
                            : `linear-gradient(180deg, ${item.swatch.top} 55%, ${item.swatch.bottom} 55%)`,
                      }}
                    />
                  ) : (
                    <GameIcon
                      name={
                        item.baseType === 'stove'
                          ? 'cook'
                          : item.baseType === 'decor'
                            ? 'forage'
                            : 'appliance'
                      }
                      className="h-6 w-6 text-[#4A3525]"
                    />
                  )}
                </div>

                {/* Concise Uppercase Name */}
                <span className="w-full truncate font-display text-[8px] font-extrabold leading-none text-[#4A3525]">
                  {shortLabel(item.name)}
                </span>

                {/* Top-Right Badge (Owned Count / Price / Marker) */}
                {item.ownedQty > 0 ? (
                  <span className="absolute -right-1 -top-1 rounded-full border border-[#4A3525] bg-[#8EA276] px-1 text-[8px] font-extrabold text-white">
                    ×{item.ownedQty}
                  </span>
                ) : item.kind === 'pet' ? (
                  <span className="absolute -right-1 -top-1 rounded-full border border-[#4A3525] bg-[#FFFBEB] px-1 text-[8px] font-extrabold text-[#4F6D4E]">
                    {item.equipped ? <Check className="inline h-2.5 w-2.5" /> : item.unlocked ? 'Pet' : `${item.cost}G`}
                  </span>
                ) : item.cost > 0 ? (
                  <span className="absolute -right-1 -top-1 rounded-full border border-[#4A3525] bg-[#FDE68A] px-1 text-[8px] font-extrabold text-[#4A3525]">
                    {item.cost}G
                  </span>
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
