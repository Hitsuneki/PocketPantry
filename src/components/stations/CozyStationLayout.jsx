import { useMemo, useState } from 'react';
import {
  BookOpen,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import GameArtIcon from '../assets/GameArtIcon';
import IndexModal from './IndexModal';

const ARC_4 = [
  { x: -186, y: -74 },
  { x: -186, y: 74 },
  { x: 186, y: -74 },
  { x: 186, y: 74 },
];

const ARC_6 = [
  { x: -178, y: -102 },
  { x: -214, y: 0 },
  { x: -178, y: 102 },
  { x: 178, y: -102 },
  { x: 214, y: 0 },
  { x: 178, y: 102 },
];

function OrbitalSocket({ index, item, label, onRemove, isAlchemy }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={() => item && onRemove(index)}
        disabled={!item}
        aria-label={item ? `Remove ${item.name} from ${label}` : `Empty ${label}`}
        title={item ? `Click to remove ${item.name}` : `Pick an item from the drawer to fill ${label}`}
        className={`group relative flex h-[74px] w-[74px] items-center justify-center rounded-full transition sm:h-[84px] sm:w-[84px] ${
          item
            ? 'bg-cream-light ring-[2.5px] ring-honey-ring shadow-[0_10px_24px_-14px_rgb(62_49_38/0.4)] hover:-translate-y-0.5'
            : 'bg-slot shadow-[inset_0_0_0_2px_var(--color-slot-ring)]'
        }`}
      >
        {item ? (
          <>
            <GameArtIcon
              type={item.id.startsWith('rune_') ? 'rune' : 'ingredient'}
              id={item.id}
              className="h-11 w-11 sm:h-12 sm:w-12"
            />
            <span
              aria-hidden
              className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-coral text-white ring-2 ring-cream-light transition group-hover:scale-110"
            >
              <Minus className="h-3 w-3" strokeWidth={3.5} />
            </span>
          </>
        ) : (
          <Plus
            className={`h-5 w-5 ${isAlchemy ? 'text-lilac/80' : 'text-taupe/75'}`}
            strokeWidth={2.6}
          />
        )}
      </button>

      <span className="max-w-[92px] truncate rounded-full bg-cream-light/90 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ink-soft">
        {item ? item.name : label}
      </span>
    </div>
  );
}

/**
 * Shared Cozy Organic Station Layout for Bake, Cook, Cauldron & Rune Altar.
 * Two-zone asymmetric composition:
 *  - Zone A (Left/Center): atmospheric patterned backdrop, ivory tabletop pedestal,
 *    orbital circular slots, live outcome preview pill, and pill action cluster.
 *  - Zone B (Right): scalloped pantry/reagent drawer with 4-column circular slots,
 *    vertical monochrome category tabs, search, and hover spotlight tooltip.
 */
export default function CozyStationLayout({
  theme = 'bake', // 'bake' | 'cook' | 'cauldron' | 'runes'
  title,
  badgeIcon,
  badgeToneClass = 'text-amber-ink',
  drawerTitle = 'Pantry & Crops',
  slotCount = 4,
  minRequired = 2,
  slots,
  slotLabels,
  materials,
  categoryTabs = [],
  onAddMaterial,
  onRemoveSlot,
  onClearSlots,
  onCraft,
  actionLabel,
  outcomePreview, // null | { known: true, name, artType, artId, caption } | { known: false }
  renderVessel,
  edgeArrow,
  children, // result modal
}) {
  const [activeCategory, setActiveCategory] = useState(categoryTabs[0]?.id || 'all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [hoveredItem, setHoveredItem] = useState(null);
  const [indexOpen, setIndexOpen] = useState(false);

  const isAlchemy = theme === 'cauldron' || theme === 'runes';
  const slottedIds = slots.filter(Boolean);
  const slottedCounts = useMemo(
    () =>
      slottedIds.reduce((acc, id) => {
        acc[id] = (acc[id] || 0) + 1;
        return acc;
      }, {}),
    [slottedIds]
  );

  const canCraft = slottedIds.length >= minRequired;
  const neededCount = Math.max(0, minRequired - slottedIds.length);
  const arcCoords = slotCount === 6 ? ARC_6 : ARC_4;

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((item) => {
      if (activeCategory !== 'all' && item.drawerCategory !== activeCategory) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [materials, activeCategory, search]);

  const glowStyle =
    theme === 'bake'
      ? 'radial-gradient(circle at 38% 50%, rgba(245, 199, 84, 0.22) 0%, rgba(245, 199, 84, 0.06) 38%, transparent 68%)'
      : theme === 'cook'
        ? 'radial-gradient(circle at 38% 50%, rgba(214, 134, 88, 0.18) 0%, rgba(143, 166, 122, 0.08) 38%, transparent 68%)'
        : theme === 'cauldron'
          ? 'radial-gradient(circle at 38% 50%, rgba(155, 126, 222, 0.22) 0%, rgba(155, 126, 222, 0.06) 38%, transparent 68%)'
          : 'radial-gradient(circle at 38% 50%, rgba(120, 114, 206, 0.24) 0%, rgba(245, 199, 84, 0.06) 40%, transparent 68%)';

  const minGridSlots = 16;
  const emptyFillerCount = Math.max(
    0,
    Math.max(minGridSlots, Math.ceil(Math.max(filteredMaterials.length, 1) / 4) * 4) -
      filteredMaterials.length
  );

  return (
    <section
      className={`relative h-screen w-screen overflow-hidden ${
        isAlchemy ? 'bg-cozy-stars' : 'bg-cozy-kitchen'
      }`}
    >
      {/* Atmospheric Radial Vignette Glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: glowStyle }}
      />

      {/* Edge Transition Arrow (COOK > / < BAKE / RUNES > / < CAULDRON) */}
      {edgeArrow}

      {/* ── Zone A: Left / Center Atmospheric Station Stage ── */}
      <div className="relative flex h-full w-full flex-col items-center justify-between px-4 pb-20 pt-16 sm:pt-18 lg:pr-[372px]">
        {/* Top Station Pill + Live Outcome Preview Pill */}
        <header className="flex flex-col items-center gap-2 text-center">
          <div className="cozy-float inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-extrabold text-espresso">
            <span className={`inline-flex items-center gap-1.5 ${badgeToneClass}`}>
              {badgeIcon}
            </span>
            <span className="font-display text-sm font-bold text-espresso">{title}</span>
          </div>

          {/* Live Potential Outcome Preview Bubble (appears once 2+ items are slotted) */}
          <div className="min-h-[34px]">
            {slottedIds.length >= 2 && outcomePreview && (
              outcomePreview.known ? (
                <div className="inline-flex animate-pop-in items-center gap-2 rounded-full bg-cream-light py-1 pl-2 pr-4 text-xs font-extrabold text-espresso ring-2 ring-honey-ring">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-honey-soft">
                    <GameArtIcon
                      type={outcomePreview.artType}
                      id={outcomePreview.artId}
                      className="h-5 w-5"
                    />
                  </span>
                  <span className="font-display text-espresso">{outcomePreview.name}</span>
                  <span className="rounded-full bg-honey px-2 py-0.5 text-[10px] font-black text-espresso">
                    {outcomePreview.caption}
                  </span>
                </div>
              ) : (
                <div className="inline-flex animate-fade-in items-center gap-1.5 rounded-full bg-cream-light/90 px-4 py-1.5 text-xs font-bold text-taupe">
                  <Sparkles className="h-3.5 w-3.5 text-amber-ink" />
                  <span>Mystery Creation · Add more or test!</span>
                </div>
              )
            )}
          </div>
        </header>

        {/* Center Organic Pedestal + Orbital Circular Slots */}
        <div className="relative flex flex-1 items-center justify-center">
          <div className="relative flex h-[310px] w-[470px] max-w-[94vw] items-center justify-center sm:h-[340px] sm:w-[520px]">
            {/* Faint Magic Ring for Rune Altar */}
            {theme === 'runes' && (
              <div
                aria-hidden
                className="animate-slow-spin pointer-events-none absolute h-[296px] w-[296px] rounded-full border-2 border-dashed border-lilac/40"
              />
            )}

            {/* Soft Ivory Tabletop Medallion */}
            <div className="relative flex h-[232px] w-[232px] items-center justify-center rounded-full bg-cream-light/90 shadow-[0_18px_44px_-24px_rgb(62_49_38/0.35)] sm:h-[260px] sm:w-[260px]">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-3 rounded-full border-2 border-dashed border-dotted-line"
              />

              {/* Subtle Idle Atmosphere Motes (Steam / Bubbles / Starlight) */}
              <div aria-hidden className="pointer-events-none absolute inset-0 overflow-visible">
                <span
                  className={`animate-steam-drift absolute left-[42%] top-[14%] h-3 w-3 rounded-full ${
                    isAlchemy ? 'bg-lilac/50' : 'bg-honey/55'
                  }`}
                />
                <span
                  className={`animate-steam-drift absolute left-[56%] top-[10%] h-2.5 w-2.5 rounded-full ${
                    isAlchemy ? 'bg-honey/60' : 'bg-cream-light'
                  }`}
                  style={{ animationDelay: '1.1s' }}
                />
                <span
                  className={`animate-steam-drift absolute left-[48%] top-[18%] h-2 w-2 rounded-full ${
                    isAlchemy ? 'bg-lilac/45' : 'bg-tan/60'
                  }`}
                  style={{ animationDelay: '2s' }}
                />
              </div>

              {/* Hero Appliance Vessel */}
              <div className="relative z-10 scale-110 transition-transform duration-300 sm:scale-125">
                {renderVessel(canCraft)}
              </div>
            </div>

            {/* Orbital Circular Ingredient Sockets */}
            {arcCoords.map((pos, idx) => {
              const itemId = slots[idx];
              const item = itemId ? materials.find((m) => m.id === itemId) : null;
              return (
                <div
                  key={idx}
                  className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
                  style={{
                    marginLeft: `${pos.x}px`,
                    marginTop: `${pos.y}px`,
                  }}
                >
                  <OrbitalSocket
                    index={idx}
                    item={item}
                    label={slotLabels[idx]}
                    onRemove={onRemoveSlot}
                    isAlchemy={isAlchemy}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Floating Pill Action Cluster */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              data-tutorial={theme === 'bake' ? 'station-bake-action' : undefined}
              disabled={!canCraft}
              onClick={onCraft}
              title={
                !canCraft
                  ? `Add ${neededCount} more item${neededCount === 1 ? '' : 's'} to ${actionLabel.toLowerCase()}`
                  : undefined
              }
              className={`cozy-pill px-8 py-3 text-sm ${
                canCraft ? 'cozy-pill-dark' : 'cozy-pill-soft'
              }`}
            >
              <Play className="h-4 w-4 fill-current" />
              <span className="font-display">{actionLabel}</span>
            </button>

            <button
              type="button"
              disabled={slottedIds.length === 0}
              onClick={onClearSlots}
              className="cozy-pill cozy-pill-soft px-4 py-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>

            <button
              type="button"
              onClick={() => setIndexOpen(true)}
              className="cozy-pill cozy-pill-soft px-4 py-3 text-xs"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Recipe Book</span>
            </button>
          </div>

          <p className="min-h-[16px] text-xs font-bold text-taupe">
            {canCraft
              ? `Click ${actionLabel} to test your ${slottedIds.length}-item combination`
              : `Pick ${neededCount} more item${neededCount === 1 ? '' : 's'} from the drawer`}
          </p>
        </div>
      </div>

      {/* ── Zone B: Right-Hand Scalloped Pantry / Reagent Drawer ── */}
      <aside
        data-tutorial={theme === 'bake' ? 'station-bake-drawer' : undefined}
        aria-label={drawerTitle}
        className="pointer-events-auto fixed bottom-0 right-0 top-[72px] z-30 hidden w-[364px] animate-drawer-in lg:flex"
      >
        {/* Hover Spotlight Tooltip Bubble to the left of the drawer */}
        {hoveredItem && (
          <div className="pointer-events-none absolute right-[calc(100%+10px)] top-1/2 w-52 -translate-y-1/2 animate-fade-in rounded-[24px] bg-cream-light p-3.5 shadow-[0_12px_30px_-14px_rgb(62_49_38/0.35)]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream">
                <GameArtIcon
                  type={hoveredItem.id.startsWith('rune_') ? 'rune' : 'ingredient'}
                  id={hoveredItem.id}
                  className="h-8 w-8"
                />
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-espresso">
                  {hoveredItem.name}
                </p>
                <p className="truncate text-[10px] font-extrabold uppercase tracking-wider text-taupe">
                  {hoveredItem.categoryLabel || hoveredItem.badge || 'Ingredient'}
                </p>
              </div>
            </div>
            {hoveredItem.note && (
              <p className="mt-2 text-[11px] font-semibold leading-snug text-ink-soft">
                {hoveredItem.note}
              </p>
            )}
          </div>
        )}

        {/* Scalloped Surface */}
        <div className="cozy-drawer-shadow pointer-events-none absolute inset-0">
          <div className="cozy-scallop-left h-full w-full" />
        </div>

        <div className="relative flex h-full w-full gap-2.5 pb-4 pl-9 pr-3 pt-4">
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-2 pb-3">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 truncate font-display text-base font-bold text-espresso">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-honey" aria-hidden />
                  <span className="truncate">{drawerTitle}</span>
                </h2>
                <p className="pl-4 text-[11px] font-bold text-taupe">
                  Click any item to slot ({slottedIds.length}/{slotCount})
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSearchOpen((v) => !v);
                  if (searchOpen) setSearch('');
                }}
                aria-label="Search ingredients"
                className={`cozy-icon-btn h-9 w-9 ${
                  searchOpen ? '!bg-cocoa-soft !text-cream-light' : ''
                }`}
              >
                {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
              </button>
            </div>

            {searchOpen && (
              <div className="mb-2.5">
                <input
                  autoFocus
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ingredients…"
                  className="cozy-input h-9 px-3.5 text-xs"
                />
              </div>
            )}

            {/* 4-Column Circular Slot Grid */}
            <div className="cozy-scroll -mr-1 min-h-0 flex-1 overflow-y-auto pr-1 pt-1">
              {filteredMaterials.length === 0 ? (
                <div className="rounded-3xl bg-cream-light/80 px-4 py-8 text-center">
                  <p className="font-display text-sm font-bold text-espresso">No items here</p>
                  <p className="mt-1 text-xs font-bold text-taupe">
                    {search
                      ? 'Try clearing your search.'
                      : 'Harvest in the Garden or restock at the Market.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-x-2.5 gap-y-3 p-0.5">
                  {filteredMaterials.map((item) => {
                    const usedCount = slottedCounts[item.id] || 0;
                    const remaining = item.qty - usedCount;
                    const disabled = remaining <= 0 || slots.every(Boolean);

                    return (
                      <div key={item.id} className="relative">
                        <button
                          type="button"
                          data-tutorial={theme === 'bake' ? `bake-ingredient-${item.id}` : undefined}
                          disabled={disabled}
                          onClick={() => onAddMaterial(item.id)}
                          onMouseEnter={() => setHoveredItem(item)}
                          onMouseLeave={() =>
                            setHoveredItem((cur) => (cur?.id === item.id ? null : cur))
                          }
                          aria-label={`Add ${item.name} (${remaining} remaining)`}
                          data-filled="true"
                          data-selected={usedCount > 0}
                          className={`cozy-slot ${disabled ? 'opacity-45' : ''}`}
                        >
                          <GameArtIcon
                            type={item.id.startsWith('rune_') ? 'rune' : 'ingredient'}
                            id={item.id}
                            className="h-9 w-9"
                          />
                        </button>
                        <span className="pointer-events-none absolute -left-1 -top-1 min-w-[20px] rounded-full bg-cocoa px-1.5 py-0.5 text-center text-[10px] font-black leading-none text-cream-light">
                          {remaining}
                        </span>
                      </div>
                    );
                  })}

                  {Array.from({ length: emptyFillerCount }, (_, i) => (
                    <div key={`empty-${i}`} className="cozy-slot cozy-slot-empty" aria-hidden />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Vertical Monochrome Circular Category Tabs */}
          {categoryTabs.length > 0 && (
            <nav aria-label="Material categories" className="flex flex-col items-center gap-2.5 pt-10">
              {categoryTabs.map((tab) => {
                const active = activeCategory === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-active={active}
                    aria-pressed={active}
                    aria-label={tab.label}
                    title={tab.label}
                    onClick={() => setActiveCategory(tab.id)}
                    className="cozy-tab-circle group"
                  >
                    <Icon className="h-4 w-4" strokeWidth={2.4} />
                    <span className="pointer-events-none absolute right-full mr-2 hidden whitespace-nowrap rounded-full bg-cocoa px-2.5 py-1 text-[10px] font-extrabold text-cream-light group-hover:block">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </aside>

      {/* Compact Horizontal Drawer Fallback for Narrow Screens (< lg) */}
      <div className="cozy-float fixed inset-x-3 bottom-20 z-30 flex items-center gap-2 overflow-x-auto rounded-full px-3 py-2 lg:hidden">
        {filteredMaterials.slice(0, 10).map((item) => {
          const remaining = item.qty - (slottedCounts[item.id] || 0);
          const disabled = remaining <= 0 || slots.every(Boolean);
          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              onClick={() => onAddMaterial(item.id)}
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream disabled:opacity-45"
            >
              <GameArtIcon
                type={item.id.startsWith('rune_') ? 'rune' : 'ingredient'}
                id={item.id}
                className="h-8 w-8"
              />
              <span className="absolute -left-0.5 -top-0.5 rounded-full bg-cocoa px-1 text-[9px] font-black text-cream-light">
                {remaining}
              </span>
            </button>
          );
        })}
      </div>

      {/* Craft Result Modal */}
      {children}

      {/* Quick-Peek Recipe Book Modal */}
      <IndexModal open={indexOpen} onClose={() => setIndexOpen(false)} />
    </section>
  );
}
