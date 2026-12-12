import { useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Play, Plus, RotateCcw, Sparkles, Star } from 'lucide-react';
import { COOK_RECIPES, sortItemIds } from '../../data/recipes';
import { useGame } from '../../context/useGame';
import GameArtIcon from '../assets/GameArtIcon';
import GameIcon from '../assets/GameIcon';
import { CustomerCritterSprite, PetSprite } from '../assets/IsometricSprites';
import CozyModal from '../ui/CozyModal';

const EMPTY_SLOTS = [null, null, null, null];
const PAGE_SIZE = 5;

function EarToppedSlotCard({ index, item, onRemove, accentClass }) {
  return (
    <button
      type="button"
      onClick={() => item && onRemove(index)}
      disabled={!item}
      aria-label={item ? `Remove ${item.name} from slot ${index + 1}` : `Empty slot ${index + 1}`}
      title={item ? `Tap to remove ${item.name}` : 'Pick an ingredient below to fill this slot'}
      className={`group relative flex h-24 w-24 flex-col items-center justify-center rounded-full p-2 text-center transition sm:h-28 sm:w-28 ${
        item
          ? 'cozy-ring bg-cream-light shadow-[0_10px_24px_-16px_rgb(62_49_38/0.4)] hover:-translate-y-0.5'
          : 'bg-slot/95 shadow-[inset_0_0_0_2px_var(--color-slot-ring)]'
      }`}
    >
      {/* Soft borderless critter ear nubs */}
      <span
        aria-hidden
        className={`pointer-events-none absolute -top-1.5 left-4 -z-0 h-4 w-4 rounded-full opacity-85 ${accentClass}`}
      />
      <span
        aria-hidden
        className={`pointer-events-none absolute -top-1.5 right-4 -z-0 h-4 w-4 rounded-full opacity-85 ${accentClass}`}
      />

      {item && (
        <span
          aria-hidden
          className="absolute right-0.5 top-0.5 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-coral text-white ring-2 ring-cream-light transition group-hover:scale-110"
        >
          <Minus className="h-3 w-3" strokeWidth={3} />
        </span>
      )}

      <span className="relative z-10 text-[10px] font-extrabold uppercase tracking-wider text-taupe">
        {index < 2 ? 'Core' : 'Extra'} {index + 1}
      </span>

      {item ? (
        <>
          <GameArtIcon type="ingredient" id={item.id} className="relative z-10 mt-0.5 h-10 w-10 sm:h-12 sm:w-12" />
          <span className="relative z-10 mt-1 line-clamp-1 w-full px-1 font-display text-[11px] font-bold text-espresso">
            {item.name}
          </span>
        </>
      ) : (
        <>
          <span className="relative z-10 mt-1 flex h-7 w-7 items-center justify-center rounded-full bg-cream-light/90 text-taupe">
            <Plus className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <span className="relative z-10 mt-1 text-[10px] font-bold text-taupe">Add Item</span>
        </>
      )}
    </button>
  );
}

export default function KitchenCraftStage({
  stationWing,
  title,
  badgeIcon,
  badgeToneClass,
  bgClass,
  earAccentClass,
  actionBtnClass,
  renderVessel,
  edgeArrow,
  leftPetId,
  rightCritterId,
}) {
  const { state, experimentCook, clearCookResult } = useGame();
  const [slots, setSlots] = useState(EMPTY_SLOTS);
  const [page, setPage] = useState(0);

  const slottedItems = slots.filter(Boolean);
  const counts = slottedItems.reduce((result, id) => {
    result[id] = (result[id] || 0) + 1;
    return result;
  }, {});

  const ownedIngredients = state.inventory.ingredients.filter((item) => item.qty > 0);
  const totalPages = Math.max(1, Math.ceil(ownedIngredients.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleIngredients = ownedIngredients.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE
  );

  const addItem = (itemId) => {
    const item = state.inventory.ingredients.find((entry) => entry.id === itemId);
    if (!item || (counts[itemId] || 0) >= item.qty) return;
    const openIndex = slots.findIndex((slot) => slot === null);
    if (openIndex < 0) return;
    setSlots((current) => current.map((slot, index) => (index === openIndex ? itemId : slot)));
  };

  const removeItem = (index) => {
    setSlots((current) => current.map((slot, slotIndex) => (slotIndex === index ? null : slot)));
  };

  const wingRecipes = COOK_RECIPES.filter((r) => r.stationWing === stationWing);
  const matchingRecipe =
    wingRecipes.find((r) => sortItemIds(r.ingredients) === sortItemIds(slottedItems)) ||
    COOK_RECIPES.find((r) => sortItemIds(r.ingredients) === sortItemIds(slottedItems));
  const isFirstBonus = Boolean(matchingRecipe && !state.firstDiscoveries?.[matchingRecipe.id]);

  const result = state.lastCookResult;
  const resultRecipe = result?.recipeId
    ? COOK_RECIPES.find((r) => r.id === result.recipeId)
    : null;

  const canCraft = slottedItems.length >= 2;
  const neededCount = Math.max(0, 2 - slottedItems.length);
  const actionVerb = stationWing === 'bake' ? 'Bake' : 'Cook';

  return (
    <section
      className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 pb-20 pt-16 sm:px-20 sm:pb-22 sm:pt-20 ${bgClass}`}
    >
      {/* Edge Arrow Sub-Navigation */}
      {edgeArrow}

      {/* Compact Header Pill */}
      <header className="flex flex-col items-center text-center">
        <div className="cozy-float inline-flex flex-wrap items-center justify-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold text-espresso">
          <span className={`inline-flex items-center gap-1.5 ${badgeToneClass}`}>
            {badgeIcon}
            <span className="font-display text-sm font-bold text-espresso">{title}</span>
          </span>
          {matchingRecipe && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] font-extrabold text-sage-deep">
              <span>Matches {matchingRecipe.name}!</span>
              {isFirstBonus && (
                <span className="rounded-full bg-honey px-1.5 py-0.5 text-[10px] font-black text-espresso">
                  +{matchingRecipe.firstDiscoveryGold}G First Bonus
                </span>
              )}
            </span>
          )}
        </div>
      </header>

      {/* Center Stage: 2 Left Circular Slots — Vessel — 2 Right Circular Slots */}
      <div className="flex flex-col items-center justify-center">
        <div className="flex items-center justify-center gap-4 sm:gap-9">
          <div className="flex flex-col gap-3.5 sm:gap-5">
            {[0, 1].map((idx) => {
              const item = slots[idx]
                ? state.inventory.ingredients.find((e) => e.id === slots[idx])
                : null;
              return (
                <EarToppedSlotCard
                  key={idx}
                  index={idx}
                  item={item}
                  onRemove={removeItem}
                  accentClass={earAccentClass}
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
                    ? `Add ${neededCount} more ingredient${neededCount === 1 ? '' : 's'} to ${actionVerb.toLowerCase()}`
                    : undefined
                }
                onClick={() => {
                  experimentCook(slottedItems, stationWing);
                  setSlots(EMPTY_SLOTS);
                }}
                className={`cozy-pill px-6 py-2.5 text-xs sm:text-sm ${
                  canCraft ? actionBtnClass : 'cozy-pill-soft'
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{actionVerb}</span>
              </button>

              <button
                type="button"
                disabled={slottedItems.length === 0}
                title={slottedItems.length === 0 ? 'No ingredients slotted' : 'Clear all slots'}
                onClick={() => setSlots(EMPTY_SLOTS)}
                className="cozy-pill cozy-pill-soft px-4 py-2.5 text-xs sm:text-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>

            <p className="mt-1.5 min-h-[16px] text-[11px] font-bold text-taupe">
              {canCraft
                ? matchingRecipe
                  ? `Ready to ${actionVerb.toLowerCase()} ${matchingRecipe.name}`
                  : `Ready to experiment with ${slottedItems.length} ingredients`
                : `Pick ${neededCount} more ingredient${neededCount === 1 ? '' : 's'} to ${actionVerb.toLowerCase()}`}
            </p>
          </div>

          <div className="flex flex-col gap-3.5 sm:gap-5">
            {[2, 3].map((idx) => {
              const item = slots[idx]
                ? state.inventory.ingredients.find((e) => e.id === slots[idx])
                : null;
              return (
                <EarToppedSlotCard
                  key={idx}
                  index={idx}
                  item={item}
                  onRemove={removeItem}
                  accentClass={earAccentClass}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Ingredient Ribbon */}
      <div className="cozy-float w-full max-w-3xl rounded-[26px] px-3.5 py-2.5">
        {ownedIngredients.length === 0 ? (
          <div className="py-3 text-center text-xs font-bold text-taupe">
            Your pantry has no ingredients right now — harvest in the Garden or restock at the Market.
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2.5">
            <div className="grid flex-1 grid-cols-5 gap-2">
              {visibleIngredients.map((item) => {
                const remaining = item.qty - (counts[item.id] || 0);
                const disabled = remaining <= 0 || slots.every(Boolean);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={disabled}
                    title={
                      remaining <= 0
                        ? `All ${item.name} are already slotted`
                        : slots.every(Boolean)
                          ? 'All 4 slots are full'
                          : `Add ${item.name} (${remaining} left)`
                    }
                    onClick={() => addItem(item.id)}
                    className={`relative flex items-center gap-2 rounded-[20px] px-2.5 py-2 text-left transition ${
                      disabled
                        ? 'cursor-not-allowed bg-slot/65 opacity-50'
                        : 'bg-card hover:-translate-y-0.5 hover:bg-cream-light hover:ring-2 hover:ring-honey-ring/80'
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream-light text-lg">
                      <GameArtIcon type="ingredient" id={item.id} className="h-8 w-8" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-xs font-bold text-espresso">
                        {item.name}
                      </div>
                      <div className="text-[11px] font-extrabold text-sage-deep">
                        ×{remaining}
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
                aria-label="Previous ingredients"
                title="Previous ingredients"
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
                aria-label="Next ingredients"
                title="Next ingredients"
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
        onClose={clearCookResult}
        size="sm"
        pattern
        bodyClassName="pt-2 text-center"
      >
        {result && (
          <div className="flex flex-col items-center">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold ${
                result.type === 'discovery'
                  ? 'bg-honey text-espresso'
                  : result.type === 'sample'
                    ? 'bg-sage-soft text-sage-deep'
                    : 'bg-slot text-ink-soft'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {result.type === 'discovery'
                  ? 'First Discovery Bonus!'
                  : result.type === 'sample'
                    ? 'Fresh Batch Ready!'
                    : 'Cozy Creation!'}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-center gap-1 text-honey-ring">
              {Array.from({
                length: result.type === 'discovery' ? 5 : result.type === 'sample' ? 4 : 3,
              }).map((_, idx) => (
                <Star key={idx} className="h-5 w-5 fill-honey stroke-amber-ink" />
              ))}
            </div>

            <div className="mt-4 flex items-center justify-center gap-4">
              <div className="pointer-events-none hidden sm:block">
                <PetSprite petId={leftPetId} />
              </div>

              <div className="cozy-ring flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-cream-light text-5xl">
                {resultRecipe ? (
                  <GameArtIcon type="recipe" id={resultRecipe.id} className="h-16 w-16" />
                ) : (
                  <GameIcon name="effect-sparkle" className="h-12 w-12" />
                )}
              </div>

              <div className="pointer-events-none hidden sm:block">
                <CustomerCritterSprite critterId={rightCritterId} />
              </div>
            </div>

            <h2 className="mt-4 font-display text-2xl font-bold text-espresso">
              {resultRecipe?.name || 'Experimental Hearth Stew'}
            </h2>
            <p className="cozy-ruled mt-2 w-full pb-3 text-xs font-bold text-taupe">
              {result.message}
            </p>

            <button
              type="button"
              onClick={clearCookResult}
              className={`cozy-pill mt-5 px-7 py-2.5 font-display text-sm ${
                result.type === 'discovery' ? 'cozy-pill-honey' : 'cozy-pill-sage'
              }`}
            >
              Collect & Continue
            </button>
          </div>
        )}
      </CozyModal>
    </section>
  );
}
