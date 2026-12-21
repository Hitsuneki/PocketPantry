import { useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Croissant,
  Flame,
  FlaskConical,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useWorkstation } from '../../hooks/useWorkstation';
import GameArtIcon from '../assets/GameArtIcon';
import GameIcon from '../assets/GameIcon';
import IndexModal from '../stations/IndexModal';
import BakeStage from './stages/BakeStage';
import CookStage from './stages/CookStage';
import CauldronStage from './stages/CauldronStage';
import RuneAltarStage from './stages/RuneAltarStage';
import IngredientCard from './ui/IngredientCard';
import RecipePreviewCard from './ui/RecipePreviewCard';
import StationSlot from './ui/StationSlot';
import StationButton from './ui/StationButton';
import CraftingLoader from './ui/CraftingLoader';
import ResultRevealCard from './ui/ResultRevealCard';
import BackgroundPicker from './ui/BackgroundPicker';
import BatchCraftControl from './ui/BatchCraftControl';
import DiscoveredBatchModal from './ui/DiscoveredBatchModal';

const ARC_4 = [
  { x: -278, y: -92 },
  { x: -278, y: 92 },
  { x: 278, y: -92 },
  { x: 278, y: 92 },
];

const ARC_6 = [
  { x: -252, y: -118 },
  { x: -288, y: 0 },
  { x: -252, y: 118 },
  { x: 252, y: -118 },
  { x: 288, y: 0 },
  { x: 252, y: 118 },
];

const STAGE_COMPONENTS = {
  bake: BakeStage,
  cook: CookStage,
  cauldron: CauldronStage,
  rune: RuneAltarStage,
};

const STATION_BADGE_ICONS = {
  bake: Croissant,
  cook: Flame,
  cauldron: FlaskConical,
  rune: Sparkles,
};

function EdgeArrowIcon({ edgeArrow, accent }) {
  if (edgeArrow.iconType === 'game') {
    return <GameIcon name={edgeArrow.iconName} className="h-4 w-4" />;
  }
  if (edgeArrow.iconName === 'flask') {
    return <FlaskConical className="h-4 w-4" style={{ color: accent.secondary }} />;
  }
  return <Sparkles className="h-4 w-4" style={{ color: accent.secondary }} />;
}

/**
 * Unified Workstation Shell composing Bake, Cook, Cauldron, and Rune Altar.
 * Preserves fixed h-screen viewport, persistent HUD clearances, middle-edge arrows,
 * right-hand pantry drawer, animated crafting loader, and dish/rune reveal modal.
 */
export default function WorkstationLayout({ stationId }) {
  const {
    theme,
    isCrafting,
    isRevealing,
    isBusy,
    craftProgress,
    loadingMessage,
    slots,
    slotItems,
    slotDropKeys,
    slottedIds,
    slottedCounts,
    lastPoppedSlot,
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
    backgroundOptions,
    selectedBackgroundId,
    selectedBackground,
    setStationBackground,
    batchCount,
    maxBatchCount,
    setBatchCount,
    discoveredFormulas,
    loadDiscoveredFormula,
  } = useWorkstation(stationId);

  const [searchOpen, setSearchOpen] = useState(false);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);

  const StageComponent = STAGE_COMPONENTS[theme.id] || BakeStage;
  const BadgeIcon = STATION_BADGE_ICONS[theme.id] || Croissant;
  const arcCoords = theme.slotCount === 6 ? ARC_6 : ARC_4;
  const { accent, edgeArrow } = theme;
  const recipeBookStartType =
    stationId === 'cauldron' ? 'cauldron_brews' : stationId === 'bake' ? 'patisserie' : undefined;
  const allSlotsFull = slots.every(Boolean);
  const hasCustomFloor = Boolean(selectedBackground?.imageUrl);

  return (
    <section
      className={`relative h-screen w-screen overflow-hidden bg-[#F2EDE0] text-[#3E3126] ${
        hasCustomFloor ? '' : theme.backdropClass
      }`}
      style={
        hasCustomFloor
          ? {
              backgroundColor: selectedBackground.swatch,
              backgroundImage: `url('${selectedBackground.imageUrl}')`,
              backgroundPosition: 'center center',
              backgroundSize: 'max(230vw, 420vh) auto',
              backgroundRepeat: 'no-repeat',
            }
          : undefined
      }
    >
      {/* Subtle Station Atmospheric Glow (only over default cream canvas) */}
      {!hasCustomFloor && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: accent.stageGlow }}
        />
      )}

      {/* Middle-Edge Station Switch Arrow (COOK > / < BAKE / RUNES > / < CAULDRON) */}
      <div
        className={`fixed z-30 ${
          edgeArrow.direction === 'right'
            ? 'right-4 top-1/2 -translate-y-1/2 lg:right-[392px]'
            : 'left-4 top-[calc(50%+88px)]'
        }`}
      >
        <button
          type="button"
          data-tutorial={edgeArrow.tutorialTarget}
          disabled={isBusy}
          onClick={handleEdgeNavigate}
          aria-label={edgeArrow.ariaLabel}
          title={edgeArrow.ariaLabel}
          className="cozy-hud-btn px-4 text-xs disabled:opacity-50"
        >
          {edgeArrow.direction === 'left' && (
            <ChevronLeft className="h-4 w-4" style={{ color: accent.primary }} />
          )}
          <EdgeArrowIcon edgeArrow={edgeArrow} accent={accent} />
          <span className="font-display tracking-wide text-[#3E3126]">{edgeArrow.label}</span>
          {isEdgeTargetLocked && edgeArrow.unlockLevel > 1 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F2EDE0] px-2 py-0.5 text-[10px] font-black text-[#8C7D6B]">
              <span>Lv.{edgeArrow.unlockLevel}</span>
              <Lock className="h-3 w-3" />
            </span>
          )}
          {edgeArrow.direction === 'right' && (
            <ChevronRight className="h-4 w-4" style={{ color: accent.primary }} />
          )}
        </button>
      </div>

      {/* ── Zone A: Left / Center Atmospheric Stage ── */}
      <div className="relative flex h-full w-full flex-col items-center justify-between px-4 pb-20 pt-16 sm:pt-18 lg:pr-[388px] xl:pl-[148px]">
        {/* Station Title Pill + Per-Station Backdrop Picker + Live Preview */}
        <header className="flex flex-col items-center gap-2.5 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <div className="inline-flex items-center gap-2.5 rounded-full bg-[#FAF6EC]/95 px-4 py-2 shadow-[0_10px_24px_-14px_rgb(62_49_38/0.35)] backdrop-blur-sm">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full"
                style={{
                  backgroundColor: accent.primarySoft,
                  color: accent.primary,
                }}
              >
                <BadgeIcon className="h-4 w-4" />
              </span>
              <span className="font-display text-sm font-bold text-[#3E3126]">{theme.title}</span>
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider"
                style={{
                  backgroundColor: accent.chipBg,
                  color: accent.chipText,
                }}
              >
                {theme.subtitle}
              </span>
            </div>

            <BackgroundPicker
              backgrounds={backgroundOptions}
              selectedId={selectedBackgroundId}
              stationTitle={theme.subtitle}
              accent={accent}
              onSelect={setStationBackground}
            />
          </div>

          {isStationLocked ? (
            <div className="inline-flex max-w-[92vw] items-center gap-2 rounded-full bg-[#FAF6EC]/95 px-4 py-2 text-xs font-extrabold text-[#3E3126] shadow-[0_10px_24px_-14px_rgb(62_49_38/0.35)]">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E6DFCE] text-[#8C7D6B]">
                <Lock className="h-3.5 w-3.5" />
              </span>
              <span>Unlocks at Level {theme.unlockLevel}</span>
              <span className="hidden text-[#8C7D6B] sm:inline">
                · Preview only until you level up
              </span>
            </div>
          ) : (
            <RecipePreviewCard preview={outcomePreview} accent={accent} />
          )}
        </header>

        {/* Centerpiece Stage + Orbital Slots */}
        <div className="relative flex flex-1 items-center justify-center">
          <div className="relative flex h-[340px] w-[520px] max-w-[94vw] items-center justify-center sm:h-[380px] sm:w-[660px]">
            <StageComponent
              isActive={canCraft}
              isCrafting={isCrafting}
              isRevealing={isRevealing}
              slotItems={isStationLocked ? [] : slotItems}
              slotDropKeys={slotDropKeys}
              accent={accent}
            />

            {arcCoords.map((pos, idx) => (
              <div
                key={idx}
                className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
                style={{
                  marginLeft:
                    pos.x < 0
                      ? `clamp(${pos.x}px, -34vw, ${Math.round(pos.x * 0.72)}px)`
                      : `clamp(${Math.round(pos.x * 0.72)}px, 34vw, ${pos.x}px)`,
                  marginTop: `${pos.y}px`,
                }}
              >
                <StationSlot
                  index={idx}
                  item={isStationLocked ? null : slotItems[idx]}
                  label={theme.slotLabels[idx]}
                  accent={accent}
                  justPopped={lastPoppedSlot?.index === idx}
                  disabled={isBusy || isStationLocked}
                  locked={isStationLocked}
                  onRemove={removeSlot}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Action Cluster OR Animated Crafting Loader */}
        <div className="flex min-h-[88px] w-full flex-col items-center justify-end gap-2">
          {isBusy ? (
            <CraftingLoader
              title={theme.craftingTitle}
              message={loadingMessage}
              progress={craftProgress}
              accent={accent}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {!isStationLocked && outcomePreview?.known && maxBatchCount > 1 && (
                  <BatchCraftControl
                    value={batchCount}
                    max={maxBatchCount}
                    accent={accent}
                    disabled={isBusy}
                    onChange={setBatchCount}
                  />
                )}

                <StationButton
                  label={
                    isStationLocked
                      ? `${theme.actionLabel} · Lv.${theme.unlockLevel}`
                      : outcomePreview?.known && batchCount > 1
                        ? `${theme.actionLabel} ×${batchCount}`
                        : theme.actionLabel
                  }
                  icon={
                    isStationLocked ? (
                      <Lock className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4 fill-current" />
                    )
                  }
                  variant="primary"
                  accent={accent}
                  disabled={!canCraft || isStationLocked}
                  tutorialId={theme.tutorialActionTarget}
                  title={
                    isStationLocked
                      ? `Reach Level ${theme.unlockLevel} to unlock ${theme.title}`
                      : !canCraft
                        ? `Add ${neededCount} more item${neededCount === 1 ? '' : 's'} to ${theme.actionLabel.toLowerCase()}`
                        : undefined
                  }
                  onClick={() => startCraft()}
                />

                <StationButton
                  label="Clear"
                  icon={<RotateCcw className="h-3.5 w-3.5 text-[#8C7D6B]" />}
                  variant="secondary"
                  disabled={isStationLocked || slottedIds.length === 0}
                  onClick={clearSlots}
                />

                <StationButton
                  label={`Batch (${discoveredFormulas.length})`}
                  icon={<Layers className="h-3.5 w-3.5" style={{ color: accent.primary }} />}
                  variant="secondary"
                  disabled={isStationLocked}
                  title={
                    isStationLocked
                      ? `Unlocks at Level ${theme.unlockLevel}`
                      : 'Batch craft already-discovered items'
                  }
                  onClick={() => setBatchModalOpen(true)}
                />

                <StationButton
                  label="Recipe Book"
                  icon={<BookOpen className="h-3.5 w-3.5" style={{ color: accent.primary }} />}
                  variant="secondary"
                  onClick={() => setIndexOpen(true)}
                />
              </div>

              <p
                className={`min-h-[16px] text-xs font-bold ${
                  hasCustomFloor
                    ? 'rounded-full bg-[#FAF6EC]/92 px-3.5 py-1 text-[#8C7D6B] shadow-[0_6px_14px_-10px_rgb(62_49_38/0.35)]'
                    : 'text-[#8C7D6B]'
                }`}
              >
                {isStationLocked
                  ? `Reach Level ${theme.unlockLevel} to unlock ${theme.title}`
                  : canCraft
                    ? `Click ${theme.actionLabel} to test your ${slottedIds.length}-item combination`
                    : `Pick ${neededCount} more item${neededCount === 1 ? '' : 's'} from the drawer`}
              </p>
            </>
          )}
        </div>
      </div>

      {/* ── Zone B: Right-Hand Warm Scalloped Pantry / Reagent Drawer ── */}
      <aside
        data-tutorial={theme.tutorialDrawerTarget}
        aria-label={theme.drawerTitle}
        className="pointer-events-auto fixed bottom-0 right-0 top-[72px] z-30 hidden w-[380px] animate-drawer-in lg:flex"
      >
        {/* Hover Spotlight Tooltip Bubble */}
        {hoveredItem && !isBusy && (
          <div className="pointer-events-none absolute right-[calc(100%+10px)] top-1/2 w-56 -translate-y-1/2 animate-fade-in rounded-3xl bg-[#FAF6EC] p-3.5 shadow-[0_14px_30px_-14px_rgb(62_49_38/0.35)]">
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                style={{ backgroundColor: accent.primarySoft }}
              >
                <GameArtIcon
                  type={hoveredItem.artType || (hoveredItem.id.startsWith('rune_') ? 'rune' : 'ingredient')}
                  id={hoveredItem.id}
                  className="h-8 w-8"
                />
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-[#3E3126]">
                  {hoveredItem.name}
                </p>
                <p className="truncate text-[10px] font-extrabold uppercase tracking-wider text-[#8C7D6B]">
                  {hoveredItem.categoryLabel || hoveredItem.badge || 'Ingredient'}
                </p>
              </div>
            </div>
            {hoveredItem.note && (
              <p className="mt-2 text-[11px] font-semibold leading-snug text-[#4A3B2E]">
                {hoveredItem.note}
              </p>
            )}
          </div>
        )}

        {/* Scalloped Warm Oat Surface */}
        <div className="cozy-drawer-shadow pointer-events-none absolute inset-0">
          <div className="cozy-scallop-left h-full w-full" />
        </div>

        <div className="relative flex h-full w-full gap-2.5 pb-4 pl-9 pr-3 pt-4">
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-2 pb-3">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 truncate font-display text-base font-bold text-[#3E3126]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: accent.primary }}
                    aria-hidden
                  />
                  <span className="truncate">{theme.drawerTitle}</span>
                </h2>
                <p className="pl-4.5 text-[11px] font-bold text-[#8C7D6B]">
                  {isStationLocked
                    ? `Locked until Level ${theme.unlockLevel}`
                    : `Click to slot · ${slottedIds.length}/${theme.slotCount} filled`}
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

            {/* 3-Column Soft Ivory Ingredient Card Grid */}
            <div className="cozy-scroll -mr-1 min-h-0 flex-1 overflow-y-auto pr-1 pt-1">
              {filteredMaterials.length === 0 ? (
                <div className="rounded-3xl bg-[#FAF6EC]/90 px-4 py-8 text-center shadow-[0_8px_18px_-14px_rgb(62_49_38/0.25)]">
                  <p className="font-display text-sm font-bold text-[#3E3126]">No items here</p>
                  <p className="mt-1 text-xs font-bold text-[#8C7D6B]">
                    {search
                      ? 'Try clearing your search.'
                      : 'Harvest in the Garden or restock at the Market.'}
                  </p>
                </div>
              ) : (
                <div
                  className={`grid grid-cols-3 gap-2.5 p-0.5 ${
                    isStationLocked ? 'grayscale-[0.55]' : ''
                  }`}
                >
                  {filteredMaterials.map((item) => {
                    const usedCount = slottedCounts[item.id] || 0;
                    const remaining = item.qty - usedCount;
                    const disabled = isStationLocked || isBusy || remaining <= 0 || allSlotsFull;

                    return (
                      <IngredientCard
                        key={item.id}
                        item={item}
                        remaining={remaining}
                        selectedCount={usedCount}
                        disabled={disabled}
                        accent={accent}
                        tutorialId={
                          theme.tutorialIngredientPrefix
                            ? `${theme.tutorialIngredientPrefix}${item.id}`
                            : undefined
                        }
                        onSelect={addMaterial}
                        onHoverStart={setHoveredItem}
                        onHoverEnd={(leftItem) =>
                          setHoveredItem((cur) => (cur?.id === leftItem.id ? null : cur))
                        }
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Vertical Circular Category Tabs */}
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
                    style={
                      active
                        ? { backgroundColor: accent.primary, color: '#FAF6EC' }
                        : undefined
                    }
                  >
                    <Icon className="h-4 w-4" strokeWidth={2.4} />
                    <span className="pointer-events-none absolute right-full mr-2 hidden whitespace-nowrap rounded-full bg-[#3E3126] px-2.5 py-1 text-[10px] font-extrabold text-[#FAF6EC] group-hover:block">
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
      <div
        className={`cozy-float fixed inset-x-3 bottom-20 z-30 flex items-center gap-2 overflow-x-auto rounded-3xl px-3 py-2 lg:hidden ${
          isStationLocked ? 'grayscale-[0.55]' : ''
        }`}
      >
        {filteredMaterials.slice(0, 12).map((item) => {
          const usedCount = slottedCounts[item.id] || 0;
          const remaining = item.qty - usedCount;
          const disabled = isStationLocked || isBusy || remaining <= 0 || allSlotsFull;

          return (
            <IngredientCard
              key={item.id}
              item={item}
              remaining={remaining}
              selectedCount={usedCount}
              disabled={disabled}
              accent={accent}
              compact
              onSelect={addMaterial}
            />
          );
        })}
      </div>

      {/* Craft Completion Reveal Modal */}
      <ResultRevealCard result={result} accent={accent} onClose={dismissResult} />

      {/* Quick-Peek Recipe Book Modal */}
      <IndexModal
        open={indexOpen}
        onClose={() => setIndexOpen(false)}
        initialTypeId={recipeBookStartType}
      />

      {/* Batch Craft Modal for Already-Discovered Items */}
      <DiscoveredBatchModal
        open={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        stationTitle={theme.title}
        actionLabel={theme.actionLabel}
        accent={accent}
        formulas={discoveredFormulas}
        onLoadFormula={loadDiscoveredFormula}
        onBatchCraft={(inputs, count) => startCraft(inputs, count)}
      />
    </section>
  );
}
