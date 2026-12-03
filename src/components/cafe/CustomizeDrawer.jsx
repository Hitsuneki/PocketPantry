import { useState } from 'react';
import {
  Armchair,
  Check,
  Package,
  Table2,
} from 'lucide-react';
import GameIcon from '../assets/GameIcon';
import {
  CUSTOMIZATION_THEMES,
  FLOOR_SWATCHES,
  THEMED_PLACEABLE_ITEMS,
  WALL_SWATCHES,
} from '../../data/cafeCustomizationCatalog';
import { PLACEABLE_CATALOG } from '../../data/seedData';
import { getApplianceAssetUrl, getFurnitureAssetUrl } from '../../data/cafeAssetManifest';
import { useGame } from '../../context/useGame';

const TABS = [
  { id: 'floors', label: 'Floors', icon: 'floor' },
  { id: 'walls', label: 'Walls', icon: 'wall' },
  { id: 'tables', label: 'Tables', icon: Table2 },
  { id: 'chairs', label: 'Chairs', icon: Armchair },
  { id: 'counters_storage', label: 'Counters & Storage', icon: Package },
  { id: 'appliances', label: 'Appliances', icon: 'appliance' },
  { id: 'stash', label: 'Stash', icon: 'stash' },
];

function getThemeCount(tab, themeId, stashCount) {
  if (tab === 'stash') return stashCount;
  if (tab === 'floors') return FLOOR_SWATCHES.filter((item) => !themeId || item.theme_id === themeId).length;
  if (tab === 'walls') return WALL_SWATCHES.filter((item) => !themeId || item.theme_id === themeId).length;
  if (tab === 'tables' || tab === 'chairs') {
    return THEMED_PLACEABLE_ITEMS.filter(
      (item) => item.category === tab && (!themeId || item.theme_id === themeId)
    ).length;
  }
  if (tab === 'appliances') {
    return THEMED_PLACEABLE_ITEMS.filter(
      (item) => item.category === tab && (!themeId || item.theme_id === themeId)
    ).length;
  }
  if (tab === 'counters_storage') {
    return THEMED_PLACEABLE_ITEMS.filter(
      (item) => item.category === tab && (!themeId || item.theme_id === themeId)
    ).length + 1;
  }
  return 0;
}

export default function CustomizeDrawer() {
  const { state, setSelectedTool, equipPet } = useGame();
  const [themeFilter, setThemeFilter] = useState(
    () => state.selectedTool.activeThemeId || 'cozy_cartoon'
  );
  const [applianceFilter, setApplianceFilter] = useState('');

  if (!state.customizeOpen) return null;

  const { tab, itemId, stashId } = state.selectedTool;
  const stashItems = state.stash || [];
  const floorOptions = FLOOR_SWATCHES.filter(
    (item) => !themeFilter || item.theme_id === themeFilter
  );
  const wallOptions = WALL_SWATCHES.filter(
    (item) => !themeFilter || item.theme_id === themeFilter
  );
  const themedOptions = THEMED_PLACEABLE_ITEMS.filter(
    (item) =>
      item.category === tab &&
      (!themeFilter || item.theme_id === themeFilter) &&
      (tab !== 'appliances' || !applianceFilter || item.baseType === applianceFilter)
  );
  const counterStorageOptions = [
    ...THEMED_PLACEABLE_ITEMS.filter(
      (item) =>
        item.category === 'counters_storage' &&
        (!themeFilter || item.theme_id === themeFilter)
    ),
    { ...PLACEABLE_CATALOG.decor, baseType: 'decor', category: 'counters_storage' },
  ];
  const selectedWallId = state.selectedTool.tab === 'walls'
    ? state.selectedTool.itemId
    : state.wallSwatch;

  const selectItem = (item, itemTab) => {
    setSelectedTool({
      tab: itemTab,
      itemId: item.id,
      baseType: item.baseType || item.id,
      theme_id: item.theme_id || null,
      variant_id: item.variant_id || null,
      toolMode: 'place',
    });
  };

  const chooseTheme = (themeId) => {
    setThemeFilter(themeId);
    setSelectedTool({ activeThemeId: themeId || null });
  };

  const visibleOptions = tab === 'floors'
    ? floorOptions
    : tab === 'walls'
      ? wallOptions
      : tab === 'tables' || tab === 'chairs' || tab === 'appliances'
        ? themedOptions
        : tab === 'counters_storage'
          ? counterStorageOptions
          : [];

  return (
    <aside className="pointer-events-auto fixed bottom-3 left-1/2 z-40 w-[min(1120px,calc(100vw-1.5rem))] -translate-x-1/2 rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/97 p-2.5 shadow-2xl backdrop-blur-md sm:p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-extrabold text-[#4A3525] sm:text-base">Café Customization</h2>
          <p className="text-[10px] font-semibold text-[#4A3525]/75 sm:text-xs">
            Pick a style, then click or drag over the room to paint and place.
          </p>
        </div>
        <div className="hidden shrink-0 items-center gap-1.5 rounded-xl bg-[#F3EAD8] px-2 py-1 text-[10px] font-bold text-[#4A3525] sm:flex">
          <span>8 themes</span>
          <span>·</span>
          <span>{FLOOR_SWATCHES.length} floors</span>
          <span>·</span>
          <span>{WALL_SWATCHES.length} walls</span>
        </div>
      </div>

      <div className="cozy-scroll mt-2 flex gap-1 overflow-x-auto pb-1">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          const count = getThemeCount(id, themeFilter, stashItems.length);
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (id === 'floors') {
                  const first = floorOptions[0] || FLOOR_SWATCHES[0];
                  selectItem(first, id);
                } else if (id === 'walls') {
                  const first = wallOptions[0] || WALL_SWATCHES[0];
                  selectItem(first, id);
                } else if (id === 'stash') {
                  setSelectedTool({ tab: id, stashId: stashItems[0]?.stashId || null, toolMode: 'place' });
                } else {
                  const options = THEMED_PLACEABLE_ITEMS.filter(
                    (item) => item.category === id && (!themeFilter || item.theme_id === themeFilter)
                  );
                  if (id === 'counters_storage') {
                    const first = counterStorageOptions[0];
                    selectItem(first, id);
                  } else {
                    const first = options[0];
                    if (first) selectItem(first, id);
                    else setSelectedTool({ tab: id, itemId: null, toolMode: 'place' });
                  }
                }
              }}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border-2 px-2 py-1.5 text-[10px] font-extrabold transition sm:px-2.5 sm:text-xs ${
                active
                  ? 'border-[#4A3525] bg-[#4F6D4E] text-white shadow-sm'
                  : 'border-transparent text-[#4A3525] hover:bg-[#F3EAD8]'
              }`}
            >
              {typeof Icon === 'string' ? (
                <GameIcon name={Icon} className="h-3.5 w-3.5" />
              ) : (
                <Icon className="h-3.5 w-3.5" />
              )}
              <span>{label}</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[9px] ${active ? 'bg-white/20' : 'bg-[#F3EAD8]'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="cozy-scroll flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => chooseTheme('')}
          className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-extrabold ${
            !themeFilter ? 'border-[#4A3525] bg-[#D99B52] text-[#4A3525]' : 'border-[#4A3525]/25 bg-[#F3EAD8] text-[#4A3525]'
          }`}
        >
          All Themes
        </button>
        {CUSTOMIZATION_THEMES.map((theme) => (
          <button
            key={theme.id}
            type="button"
            onClick={() => chooseTheme(theme.id)}
            className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-extrabold ${
              themeFilter === theme.id
                ? 'border-[#4A3525] bg-[#8EA276] text-white'
                : 'border-[#4A3525]/25 bg-[#F3EAD8] text-[#4A3525]'
            }`}
          >
            {theme.name}
            <span className="ml-1 rounded-full bg-white/50 px-1">{getThemeCount(tab, theme.id, stashItems.length)}</span>
          </button>
        ))}
      </div>

      {tab === 'appliances' && (
        <div className="mt-1 flex gap-1 overflow-x-auto">
          {[
            { id: '', label: 'All Appliances' },
            { id: 'oven', label: 'Ovens', icon: 'oven' },
            { id: 'coffee_machine', label: 'Coffee Machines', icon: 'coffee-brewer' },
            { id: 'microwave', label: 'Microwaves', icon: 'appliance' },
          ].map((filter) => (
            <button
              key={filter.id || 'all'}
              type="button"
              onClick={() => setApplianceFilter(filter.id)}
              className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold ${
                applianceFilter === filter.id ? 'bg-[#FDE68A] text-[#4A3525]' : 'bg-[#F3EAD8] text-[#4A3525]/75'
              }`}
            >
              {filter.icon && <GameIcon name={filter.icon} className="mr-1 inline h-3.5 w-3.5" />}
              {filter.label}
            </button>
          ))}
        </div>
      )}

      <div className="cozy-scroll mt-1.5 flex max-h-[20vh] min-h-12 gap-1.5 overflow-x-auto overflow-y-hidden pb-0.5">
        {tab === 'stash' ? (
          <>
            {stashItems.length === 0 ? (
              <div className="flex min-w-48 items-center rounded-xl border border-dashed border-[#4A3525]/30 bg-[#F3EAD8]/70 px-3 text-xs font-semibold text-[#4A3525]/70">
                Stash is empty. Use Stash mode on an item to store it.
              </div>
            ) : stashItems.map((entry) => {
              const active = stashId === entry.stashId;
              return (
                <button
                  key={entry.stashId}
                  type="button"
                  onClick={() => setSelectedTool({
                    tab: 'stash',
                    stashId: entry.stashId,
                    facing: entry.facing || 'S',
                    toolMode: 'place',
                  })}
                  className={`min-w-40 rounded-xl border-2 px-3 py-2 text-left ${
                    active ? 'border-[#4A3525] bg-[#FDE68A]' : 'border-[#4A3525]/25 bg-[#F3EAD8]'
                  }`}
                >
                  <span className="block truncate text-xs font-extrabold text-[#4A3525]">
                    {PLACEABLE_CATALOG[entry.objectType]?.name || entry.objectType}
                  </span>
                  {entry.applianceState && (
                    <span className="text-[10px] font-semibold text-[#4A3525]/75">
                      Lv.{entry.applianceState.level} · {entry.applianceState.slots.length} slots
                    </span>
                  )}
                </button>
              );
            })}
            <div className="mx-1 w-px shrink-0 bg-[#4A3525]/20" />
            {(state.pets || []).map((pet) => {
              const isEquipped = state.equippedPetId === pet.id;
              return (
                <button
                  key={pet.id}
                  type="button"
                  disabled={isEquipped}
                  onClick={() => equipPet(pet.id)}
                  className={`flex min-w-40 items-center gap-2 rounded-xl border-2 px-3 py-2 text-left ${
                    isEquipped ? 'border-[#4F6D4E] bg-emerald-100' : 'border-[#4A3525]/25 bg-[#F3EAD8]'
                  }`}
                >
                  <GameIcon name="pet" className="h-4 w-4" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-extrabold text-[#4A3525]">{pet.name}</span>
                    <span className="block truncate text-[10px] text-[#4A3525]/70">
                      {isEquipped ? 'Equipped' : pet.unlocked ? 'Equip pet' : `Adopt · ${pet.cost}G`}
                    </span>
                  </span>
                </button>
              );
            })}
          </>
        ) : visibleOptions.length ? (
          visibleOptions.map((item) => {
            const active = itemId === item.id || (tab === 'walls' && selectedWallId === item.id);
            const cost = item.cost ?? PLACEABLE_CATALOG[item.baseType || item.id]?.cost;
            const itemAssetUrl =
              getApplianceAssetUrl(item.baseType, item.theme_id, 'S', item.variant_id) ||
              getFurnitureAssetUrl(item.baseType, item.theme_id, 'S', item.variant_id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectItem(item, tab)}
                className={`flex min-w-40 items-center gap-2 rounded-xl border-2 px-2.5 py-2 text-left transition sm:min-w-48 ${
                  active ? 'border-[#4A3525] bg-[#FDE68A]' : 'border-[#4A3525]/25 bg-[#F3EAD8]/80 hover:bg-[#F3EAD8]'
                }`}
              >
                {(tab === 'floors' || tab === 'walls') && (
                  item.assetUrl ? (
                    <img
                      src={item.assetUrl}
                      alt=""
                      draggable="false"
                      className={`shrink-0 rounded-lg border border-[#4A3525]/50 ${
                        tab === 'floors' ? 'h-9 w-12 object-fill' : 'h-11 w-7 object-fill'
                      }`}
                    />
                  ) : (
                    <span
                      className="h-8 w-8 shrink-0 rounded-lg border border-[#4A3525]/50"
                      style={{
                        background: tab === 'floors'
                          ? `linear-gradient(135deg, ${item.light}, ${item.mid})`
                          : `linear-gradient(180deg, ${item.top} 55%, ${item.bottom} 55%)`,
                      }}
                    />
                  )
                )}
                {itemAssetUrl && (
                  <img
                    src={itemAssetUrl}
                    alt=""
                    draggable="false"
                    className="h-11 w-10 shrink-0 object-contain"
                  />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-extrabold text-[#4A3525] sm:text-xs">
                    {item.name}
                  </span>
                  <span className="block truncate text-[9px] font-semibold text-[#4A3525]/65">
                    {item.variant_id || item.description || item.theme_id || 'Functional décor'}
                  </span>
                </span>
                {active && <Check className="h-4 w-4 shrink-0 text-[#4F6D4E]" />}
                {cost > 0 && (
                  <span className="shrink-0 rounded-md bg-[#FFFBEB] px-1.5 py-1 text-[10px] font-extrabold text-[#4A3525]">
                    {cost}G
                  </span>
                )}
              </button>
            );
          })
        ) : (
          <div className="flex min-w-48 items-center rounded-xl border border-dashed border-[#4A3525]/30 bg-[#F3EAD8]/70 px-3 text-xs font-semibold text-[#4A3525]/70">
            No items in this theme filter.
          </div>
        )}
      </div>

      {tab === 'walls' && (
        <p className="mt-1 text-[9px] font-semibold text-[#4A3525]/65">
          Drag across a wall segment to apply the selected wall variant.
        </p>
      )}
    </aside>
  );
}
