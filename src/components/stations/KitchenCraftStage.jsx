import { useState } from 'react';
import { ChevronDown, ChevronUp, Play, RotateCcw, Sparkles, Star } from 'lucide-react';
import { COOK_RECIPES, sortItemIds } from '../../data/recipes';
import { useGame } from '../../context/useGame';
import { CustomerCritterSprite, PetSprite } from '../assets/IsometricSprites';

const EMPTY_SLOTS = [null, null, null, null];
const PAGE_SIZE = 5;

function EarToppedSlotCard({ index, item, onRemove, accentClass }) {
  return (
    <button
      type="button"
      onClick={() => item && onRemove(index)}
      disabled={!item}
      className={`relative flex h-24 w-28 flex-col items-center justify-center rounded-3xl border-2 border-b-4 p-2 text-center transition sm:h-28 sm:w-32 ${
        item
          ? 'cursor-pointer border-[#4A3525] bg-[#FFFBEB] shadow-md hover:-translate-y-0.5 hover:bg-[#FDE68A]/70'
          : 'border-dashed border-[#4A3525]/55 bg-[#F3EAD8]/90'
      }`}
    >
      <span
        className={`pointer-events-none absolute -top-2.5 left-4 h-3.5 w-4 rounded-t-full border-2 border-b-0 border-[#4A3525] ${accentClass}`}
      />
      <span
        className={`pointer-events-none absolute -top-2.5 right-4 h-3.5 w-4 rounded-t-full border-2 border-b-0 border-[#4A3525] ${accentClass}`}
      />

      <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#4A3525]/60">
        {index < 2 ? 'Core' : 'Extra'} {index + 1}
      </span>

      {item ? (
        <>
          <span className="mt-0.5 text-2xl sm:text-3xl">{item.icon}</span>
          <span className="mt-1 line-clamp-1 w-full font-display text-[11px] font-bold text-[#4A3525]">
            {item.name}
          </span>
          <span className="text-[9px] font-bold text-[#C86D51]">Tap to remove</span>
        </>
      ) : (
        <>
          <span className="mt-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#4A3525]/40 bg-[#FFFBEB] text-lg font-extrabold text-[#4A3525]/60">
            +
          </span>
          <span className="mt-1 text-[10px] font-bold text-[#4A3525]/65">Add Item</span>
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

  return (
    <section
      className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 pb-20 pt-16 sm:px-20 sm:pb-22 sm:pt-20 ${bgClass}`}
    >
      {/* Edge Arrow Sub-Navigation */}
      {edgeArrow}

      {/* Compact Header Pill */}
      <header className="flex flex-col items-center text-center">
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#4A3525] bg-[#FFFBEB] px-3 py-1 text-xs font-extrabold shadow-sm ${badgeToneClass}`}
        >
          {badgeIcon}
          <span className="font-display">{title}</span>
          {matchingRecipe && (
            <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] text-[#4F6D4E]">
              Matches {matchingRecipe.name}!
              {isFirstBonus ? ` (+${matchingRecipe.firstDiscoveryGold}G First Bonus)` : ''}
            </span>
          )}
        </div>
      </header>

      {/* Center Stage: 2 Left Cards — Vessel — 2 Right Cards */}
      <div className="flex flex-col items-center justify-center">
        <div className="flex items-center justify-center gap-4 sm:gap-8">
          <div className="flex flex-col gap-3 sm:gap-4">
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
            {renderVessel(slottedItems.length >= 2)}

            <div className="mt-1 flex items-center gap-3">
              <button
                type="button"
                disabled={slottedItems.length < 2}
                onClick={() => {
                  experimentCook(slottedItems, stationWing);
                  setSlots(EMPTY_SLOTS);
                }}
                className={`flex items-center gap-1.5 rounded-full border-2 border-[#4A3525] px-5 py-2 text-xs font-extrabold shadow-md transition sm:text-sm ${
                  slottedItems.length >= 2
                    ? `cursor-pointer border-b-4 text-white ${actionBtnClass}`
                    : 'cursor-not-allowed bg-stone-200 text-stone-500'
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{stationWing === 'bake' ? 'Bake' : 'Cook'}</span>
              </button>

              <button
                type="button"
                disabled={slottedItems.length === 0}
                onClick={() => setSlots(EMPTY_SLOTS)}
                className={`flex items-center gap-1.5 rounded-full border-2 border-[#4A3525] px-4 py-2 text-xs font-extrabold shadow-md transition sm:text-sm ${
                  slottedItems.length > 0
                    ? 'cursor-pointer border-b-4 bg-[#FFFBEB] text-[#4A3525] hover:bg-[#FDE68A]'
                    : 'cursor-not-allowed bg-stone-100 text-stone-400'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:gap-4">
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
      <div className="w-full max-w-3xl rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 px-3 py-2 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="grid flex-1 grid-cols-5 gap-2">
            {visibleIngredients.map((item) => {
              const remaining = item.qty - (counts[item.id] || 0);
              const disabled = remaining <= 0 || slots.every(Boolean);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => addItem(item.id)}
                  className={`relative flex items-center gap-2 rounded-xl border-2 px-2 py-1.5 text-left transition ${
                    disabled
                      ? 'cursor-not-allowed border-[#4A3525]/20 bg-stone-100 opacity-55'
                      : 'cursor-pointer border-[#4A3525]/60 bg-[#F3EAD8] hover:bg-[#FDE68A]'
                  }`}
                >
                  <span className="text-xl">{item.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-[11px] font-bold text-[#4A3525]">
                      {item.name}
                    </div>
                    <div className="text-[10px] font-extrabold text-[#4F6D4E]">
                      x{remaining}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 flex-col gap-1">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              aria-label="Previous ingredients"
              className="flex h-6 w-7 cursor-pointer items-center justify-center rounded-lg border-2 border-[#4A3525] bg-[#FDE68A] text-[#4A3525] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              aria-label="Next ingredients"
              className="flex h-6 w-7 cursor-pointer items-center justify-center rounded-lg border-2 border-[#4A3525] bg-[#FDE68A] text-[#4A3525] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Discovery / Craft Result Modal */}
      {result && (
        <div
          onClick={clearCookResult}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A3525]/55 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl border-4 border-b-8 border-[#4A3525] bg-gradient-to-b from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A] p-6 text-center shadow-2xl"
          >
            <div className="pointer-events-none absolute -left-8 -top-8 hidden sm:block">
              <PetSprite petId={leftPetId} />
            </div>
            <div className="pointer-events-none absolute -right-8 -top-8 hidden sm:block">
              <CustomerCritterSprite critterId={rightCritterId} />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#4A3525] bg-[#D99B52] px-3.5 py-1 text-xs font-extrabold text-[#4A3525] shadow-sm">
              <Sparkles className="h-4 w-4 text-white" />
              <span>
                {result.type === 'discovery'
                  ? 'First Discovery Bonus!'
                  : result.type === 'sample'
                    ? 'Fresh Batch Ready!'
                    : 'Cozy Creation!'}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-center gap-1 text-[#F59E0B]">
              {Array.from({
                length: result.type === 'discovery' ? 5 : result.type === 'sample' ? 4 : 3,
              }).map((_, idx) => (
                <Star key={idx} className="h-5 w-5 fill-current stroke-[#4A3525]" />
              ))}
            </div>

            <div className="mx-auto mt-3 flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] text-5xl shadow-md">
              {resultRecipe?.emoji || '🍲'}
            </div>

            <h2 className="mt-3 font-display text-2xl font-extrabold text-[#4A3525]">
              {resultRecipe?.name || 'Experimental Hearth Stew'}
            </h2>
            <p className="mt-1 text-xs font-bold text-[#4A3525]/80">{result.message}</p>

            <button
              type="button"
              onClick={clearCookResult}
              className="mt-5 cursor-pointer rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#8EA276] px-6 py-2.5 font-display text-sm font-bold text-white shadow-md hover:bg-[#4F6D4E]"
            >
              Collect & Continue
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
