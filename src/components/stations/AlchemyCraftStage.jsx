import { useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Play, Plus, RotateCcw, Sparkles, Star } from 'lucide-react';
import { CAULDRON_FORMULAS, RUNE_ALTAR_FORMULAS } from '../../data/apothecary';
import { COOK_RECIPES, sortItemIds } from '../../data/recipes';
import { useGame } from '../../context/useGame';
import GameArtIcon from '../assets/GameArtIcon';
import GameIcon from '../assets/GameIcon';
import { CustomerCritterSprite, PetSprite } from '../assets/IsometricSprites';
import CozyModal from '../ui/CozyModal';

const PAGE_SIZE = 5;

function ArcaneSlotCard({ index, item, onRemove, slotLabel, earClass }) {
  return (
    <button
      type="button"
      onClick={() => item && onRemove(index)}
      disabled={!item}
      aria-label={
        item ? `Remove ${item.name} from ${slotLabel} ${index + 1}` : `Empty ${slotLabel} ${index + 1}`
      }
      title={item ? `Tap to remove ${item.name}` : `Pick a reagent below for ${slotLabel} ${index + 1}`}
      className={`group relative flex h-20 w-20 flex-col items-center justify-center rounded-full p-1.5 text-center transition sm:h-24 sm:w-24 ${
        item
          ? 'bg-cream-light shadow-[0_10px_24px_-16px_rgb(62_49_38/0.4)] ring-2 ring-lilac hover:-translate-y-0.5'
          : 'bg-slot/95 shadow-[inset_0_0_0_2px_var(--color-slot-ring)]'
      }`}
    >
      <span
        aria-hidden
        className={`pointer-events-none absolute -top-1.5 left-3.5 -z-0 h-3.5 w-3.5 rounded-full opacity-80 ${earClass}`}
      />
      <span
        aria-hidden
        className={`pointer-events-none absolute -top-1.5 right-3.5 -z-0 h-3.5 w-3.5 rounded-full opacity-80 ${earClass}`}
      />

      {item && (
        <span
          aria-hidden
          className="absolute right-0 top-0 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-coral text-white ring-2 ring-cream-light transition group-hover:scale-110"
        >
          <Minus className="h-3 w-3" strokeWidth={3} />
        </span>
      )}

      <span className="relative z-10 max-w-full truncate px-1 text-[10px] font-extrabold uppercase tracking-tight text-taupe">
        {slotLabel} {index + 1}
      </span>

      {item ? (
        <>
          <GameArtIcon
            type={item.id.startsWith('rune_') ? 'rune' : 'ingredient'}
            id={item.id}
            className="relative z-10 h-9 w-9 sm:h-11 sm:w-11"
          />
          <span className="relative z-10 mt-0.5 line-clamp-1 w-full px-1 font-display text-[10px] font-bold text-espresso">
            {item.name}
          </span>
        </>
      ) : (
        <>
          <span className="relative z-10 mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-cream-light/90 text-lilac">
            <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
          </span>
          <span className="relative z-10 mt-0.5 text-[10px] font-bold text-taupe">Add</span>
        </>
      )}
    </button>
  );
}

export default function AlchemyCraftStage({
  mode, // 'cauldron' | 'runes'
  slotCount,
  minRequired,
  slotLabel,
  title,
  badgeIcon,
  bgClass,
  earClass,
  actionLabel,
  actionBtnClass,
  renderVessel,
  edgeArrow,
}) {
  const { state, synthesizeApothecary, inscribeRune, clearApothecaryResult } = useGame();
  const [slots, setSlots] = useState(() => Array(slotCount).fill(null));
  const [page, setPage] = useState(0);

  const slottedItems = slots.filter(Boolean);
  const counts = slottedItems.reduce((acc, id) => {
    acc[id] = (acc[id] || 0) + 1;
    return acc;
  }, {});

  const materials = [
    ...state.inventory.ingredients.map((item) => ({
      ...item,
      badge: item.harvested ? 'Herb' : 'Pantry',
    })),
    ...state.inventory.runes.map((item) => ({
      ...item,
      badge: 'Rune',
    })),
  ].filter((item) => item.qty > 0);

  const totalPages = Math.max(1, Math.ceil(materials.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleMaterials = materials.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE
  );

  const addItem = (itemId) => {
    const item = materials.find((entry) => entry.id === itemId);
    if (!item || (counts[itemId] || 0) >= item.qty) return;
    const openIndex = slots.findIndex((slot) => slot === null);
    if (openIndex < 0) return;
    setSlots((current) => current.map((slot, idx) => (idx === openIndex ? itemId : slot)));
  };

  const removeItem = (index) => {
    setSlots((current) => current.map((slot, slotIdx) => (slotIdx === index ? null : slot)));
  };

  const sortedInput = sortItemIds(slottedItems);
  const brewMatch =
    mode === 'cauldron'
      ? COOK_RECIPES.find(
          (r) => r.fantasyType === 'cauldron_brews' && sortItemIds(r.ingredients) === sortedInput
        )
      : null;
  const formulaMatch =
    mode === 'cauldron'
      ? CAULDRON_FORMULAS.find((f) => sortItemIds(f.inputs) === sortedInput)
      : RUNE_ALTAR_FORMULAS.find((f) => sortItemIds(f.inputs) === sortedInput);

  const brewKnown = Boolean(brewMatch && state.firstDiscoveries?.[brewMatch.id]);
  const formulaKnown = Boolean(
    formulaMatch &&
      (state.firstDiscoveries?.[formulaMatch.id] ||
        state.firstDiscoveries?.[formulaMatch.output?.id])
  );

  const matchLabel = brewKnown
    ? `Known brew: ${brewMatch.name}`
    : formulaKnown
      ? `Known formula: ${formulaMatch.output.name}`
      : null;

  const canCraft = slottedItems.length >= minRequired;
  const neededCount = Math.max(0, minRequired - slottedItems.length);
  const half = slotCount / 2;
  const leftIndices = Array.from({ length: half }, (_, idx) => idx);
  const rightIndices = Array.from({ length: half }, (_, idx) => idx + half);
  const result = state.lastApothecaryResult;
  const isNoDiscovery = result?.type === 'no_discovery';

  return (
    <section
      className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 pb-20 pt-16 sm:px-20 sm:pb-22 sm:pt-20 ${bgClass}`}
    >
      {edgeArrow}

      <header className="flex flex-col items-center text-center">
        <div className="cozy-float inline-flex flex-wrap items-center justify-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold text-espresso">
          <span className="inline-flex items-center gap-1.5 text-lilac">
            {badgeIcon}
            <span className="font-display text-sm font-bold text-espresso">{title}</span>
          </span>
        </div>
      </header>

      <div className="flex flex-col items-center justify-center">
        <div className="flex items-center justify-center gap-4 sm:gap-8">
          <div className="flex flex-col gap-3">
            {leftIndices.map((idx) => {
              const item = slots[idx] ? materials.find((e) => e.id === slots[idx]) : null;
              return (
                <ArcaneSlotCard
                  key={idx}
                  index={idx}
                  item={item}
                  onRemove={removeItem}
                  slotLabel={slotLabel}
                  earClass={earClass}
                />
              );
            })}
          </div>

          <div className="flex flex-col items-center">
            {renderVessel(canCraft)}

            <div className="mt-2 flex items-center gap-2.5">
              <button
                type="button"
                disabled={!canCraft}
                title={
                  !canCraft
                    ? `Add ${neededCount} more reagent${neededCount === 1 ? '' : 's'} to ${actionLabel.toLowerCase()}`
                    : undefined
                }
                onClick={() => {
                  if (mode === 'runes') inscribeRune(slottedItems);
                  else synthesizeApothecary(slottedItems);
                  setSlots(Array(slotCount).fill(null));
                }}
                className={`cozy-pill px-6 py-2.5 text-xs sm:text-sm ${
                  canCraft ? actionBtnClass : 'cozy-pill-soft'
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{actionLabel}</span>
              </button>

              <button
                type="button"
                disabled={slottedItems.length === 0}
                title={slottedItems.length === 0 ? 'No reagents slotted' : 'Clear all slots'}
                onClick={() => setSlots(Array(slotCount).fill(null))}
                className="cozy-pill cozy-pill-soft px-4 py-2.5 text-xs sm:text-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>

            <p className="mt-1.5 min-h-[16px] text-[11px] font-bold text-taupe">
              {canCraft
                ? matchLabel || `Ready to ${actionLabel.toLowerCase()} ${slottedItems.length} reagents`
                : `Add ${neededCount} more reagent${neededCount === 1 ? '' : 's'} to ${actionLabel.toLowerCase()}`}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {rightIndices.map((idx) => {
              const item = slots[idx] ? materials.find((e) => e.id === slots[idx]) : null;
              return (
                <ArcaneSlotCard
                  key={idx}
                  index={idx}
                  item={item}
                  onRemove={removeItem}
                  slotLabel={slotLabel}
                  earClass={earClass}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Material Ribbon */}
      <div className="cozy-float w-full max-w-3xl rounded-[26px] px-3.5 py-2.5">
        {materials.length === 0 ? (
          <div className="py-3 text-center text-xs font-bold text-taupe">
            No herbs, ingredients, or runes available yet — forage in the Garden or gather reagents first.
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2.5">
            <div className="grid flex-1 grid-cols-5 gap-2">
              {visibleMaterials.map((item) => {
                const remaining = item.qty - (counts[item.id] || 0);
                const disabled = remaining <= 0 || slots.every(Boolean);
                const badgeColor =
                  item.badge === 'Rune'
                    ? 'text-lilac'
                    : item.badge === 'Herb'
                      ? 'text-sage-deep'
                      : 'text-amber-ink';

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={disabled}
                    title={
                      remaining <= 0
                        ? `All ${item.name} are already slotted`
                        : slots.every(Boolean)
                          ? `All ${slotCount} slots are full`
                          : `Add ${item.name} (${remaining} left)`
                    }
                    onClick={() => addItem(item.id)}
                    className={`relative flex items-center gap-2 rounded-[20px] px-2.5 py-2 text-left transition ${
                      disabled
                        ? 'cursor-not-allowed bg-slot/65 opacity-50'
                        : 'bg-card hover:-translate-y-0.5 hover:bg-cream-light hover:ring-2 hover:ring-lilac/70'
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream-light text-lg">
                      <GameArtIcon
                        type={item.id.startsWith('rune_') ? 'rune' : 'ingredient'}
                        id={item.id}
                        className="h-7 w-7"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-xs font-bold text-espresso">
                        {item.name}
                      </div>
                      <div className={`text-[10px] font-extrabold ${badgeColor}`}>
                        {item.badge} · ×{remaining}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 flex-col items-center gap-1">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                aria-label="Previous materials"
                title="Previous materials"
                className="cozy-icon-btn h-7 w-7"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              {totalPages > 1 && (
                <span className="text-[10px] font-extrabold tabular-nums text-taupe">
                  {safePage + 1}/{totalPages}
                </span>
              )}
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                aria-label="Next materials"
                title="Next materials"
                className="cozy-icon-btn h-7 w-7"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Discovery / Craft Result Modal */}
      <CozyModal
        open={Boolean(result)}
        onClose={clearApothecaryResult}
        size="sm"
        pattern
        bodyClassName="pt-2 text-center"
      >
        {result && (
          <div className="flex flex-col items-center">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold ${
                result.isNewDiscovery
                  ? 'bg-honey text-espresso'
                  : isNoDiscovery
                    ? 'bg-slot text-taupe'
                    : 'bg-lilac-soft text-espresso'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {result.isNewDiscovery
                  ? 'First Discovery Bonus!'
                  : isNoDiscovery
                    ? 'No Match'
                    : 'Craft Complete!'}
              </span>
            </div>

            {!isNoDiscovery && (
              <div className="mt-3 flex items-center justify-center gap-1 text-honey-ring">
                {Array.from({ length: result.stars || 4 }).map((_, idx) => (
                  <Star key={idx} className="h-5 w-5 fill-honey stroke-amber-ink" />
                ))}
              </div>
            )}

            <div className="mt-4 flex items-center justify-center gap-4">
              {!isNoDiscovery && (
                <div className="pointer-events-none hidden sm:block">
                  <PetSprite petId="cinnamon_bun" />
                </div>
              )}

              <div
                className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-5xl ${
                  isNoDiscovery
                    ? 'bg-slot text-taupe'
                    : 'bg-cream-light ring-2 ring-lilac'
                }`}
              >
                {isNoDiscovery ? (
                  <span className="font-display text-3xl font-bold text-taupe">?</span>
                ) : result.artType === 'effect' ? (
                  <GameIcon name="effect-sparkle" className="h-14 w-14" />
                ) : (
                  <GameArtIcon type={result.artType} id={result.artId} className="h-16 w-16" />
                )}
              </div>

              {!isNoDiscovery && (
                <div className="pointer-events-none hidden sm:block">
                  <CustomerCritterSprite critterId="owl" />
                </div>
              )}
            </div>

            {!isNoDiscovery && (
              <span className="mt-3 inline-block rounded-full bg-lilac-soft px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-espresso">
                {result.badge}
              </span>
            )}

            <h2 className="mt-3 font-display text-2xl font-bold text-espresso">
              {result.name}
            </h2>
            <p className="cozy-ruled mt-2 w-full pb-3 text-xs font-bold text-taupe">
              {result.message}
            </p>

            <button
              type="button"
              onClick={clearApothecaryResult}
              className={`cozy-pill mt-5 px-7 py-2.5 font-display text-sm ${
                result.isNewDiscovery
                  ? 'cozy-pill-honey'
                  : isNoDiscovery
                    ? 'cozy-pill-soft'
                    : 'cozy-pill-dark'
              }`}
            >
              {isNoDiscovery ? 'Try Again' : 'Claim & Continue'}
            </button>
          </div>
        )}
      </CozyModal>
    </section>
  );
}
