import { useState } from 'react';
import { ChevronDown, ChevronUp, Play, RotateCcw, Sparkles, Star } from 'lucide-react';
import { CAULDRON_FORMULAS, RUNE_ALTAR_FORMULAS } from '../../data/apothecary';
import { COOK_RECIPES, sortItemIds } from '../../data/recipes';
import { useGame } from '../../context/useGame';
import { CustomerCritterSprite, PetSprite } from '../assets/IsometricSprites';

const PAGE_SIZE = 5;

function ArcaneSlotCard({ index, item, onRemove, slotLabel, earClass }) {
  return (
    <button
      type="button"
      onClick={() => item && onRemove(index)}
      disabled={!item}
      className={`relative flex h-20 w-24 flex-col items-center justify-center rounded-3xl border-2 border-b-4 p-1.5 text-center transition sm:h-24 sm:w-28 ${
        item
          ? 'cursor-pointer border-[#4A3525] bg-[#FFFBEB] shadow-md hover:-translate-y-0.5 hover:bg-violet-100'
          : 'border-dashed border-violet-900/50 bg-[#F3EAD8]/90'
      }`}
    >
      <span
        className={`pointer-events-none absolute -top-2 left-3.5 h-3 w-3.5 rounded-t-full border-2 border-b-0 border-[#4A3525] ${earClass}`}
      />
      <span
        className={`pointer-events-none absolute -top-2 right-3.5 h-3 w-3.5 rounded-t-full border-2 border-b-0 border-[#4A3525] ${earClass}`}
      />

      <span className="text-[9px] font-extrabold uppercase text-violet-900/65">
        {slotLabel} {index + 1}
      </span>

      {item ? (
        <>
          <span className="text-xl sm:text-2xl">{item.icon}</span>
          <span className="mt-0.5 line-clamp-1 w-full font-display text-[10px] font-bold text-[#4A3525]">
            {item.name}
          </span>
        </>
      ) : (
        <>
          <span className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-violet-900/35 bg-[#FFFBEB] text-sm font-extrabold text-violet-800">
            +
          </span>
          <span className="mt-0.5 text-[9px] font-bold text-violet-900/65">Add</span>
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

  const matchLabel = brewMatch
    ? `Brews ${brewMatch.name} -> Café Counter`
    : formulaMatch
      ? `Crafts ${formulaMatch.output.name}`
      : null;

  const canCraft = slottedItems.length >= minRequired;
  const half = slotCount / 2;
  const leftIndices = Array.from({ length: half }, (_, idx) => idx);
  const rightIndices = Array.from({ length: half }, (_, idx) => idx + half);
  const result = state.lastApothecaryResult;

  return (
    <section
      className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 pb-20 pt-16 sm:px-20 sm:pb-22 sm:pt-20 ${bgClass}`}
    >
      {edgeArrow}

      <header className="flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#4A3525] bg-[#FFFBEB] px-3 py-1 text-xs font-extrabold text-[#7C3AED] shadow-sm">
          {badgeIcon}
          <span className="font-display">{title}</span>
          {matchLabel && (
            <span className="ml-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] text-violet-900">
              {matchLabel}
            </span>
          )}
        </div>
      </header>

      <div className="flex flex-col items-center justify-center">
        <div className="flex items-center justify-center gap-3 sm:gap-7">
          <div className="flex flex-col gap-2.5">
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

            <div className="mt-1 flex items-center gap-3">
              <button
                type="button"
                disabled={!canCraft}
                onClick={() => {
                  if (mode === 'runes') inscribeRune(slottedItems);
                  else synthesizeApothecary(slottedItems);
                  setSlots(Array(slotCount).fill(null));
                }}
                className={`flex items-center gap-1.5 rounded-full border-2 border-[#4A3525] px-5 py-2 text-xs font-extrabold shadow-md transition sm:text-sm ${
                  canCraft
                    ? `cursor-pointer border-b-4 text-white ${actionBtnClass}`
                    : 'cursor-not-allowed bg-stone-200 text-stone-500'
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{actionLabel}</span>
              </button>

              <button
                type="button"
                disabled={slottedItems.length === 0}
                onClick={() => setSlots(Array(slotCount).fill(null))}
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

          <div className="flex flex-col gap-2.5">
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
      <div className="w-full max-w-3xl rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 px-3 py-2 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="grid flex-1 grid-cols-5 gap-2">
            {visibleMaterials.map((item) => {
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
                      : 'cursor-pointer border-[#4A3525]/60 bg-[#F3EAD8] hover:bg-violet-100'
                  }`}
                >
                  <span className="text-xl">{item.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-[11px] font-bold text-[#4A3525]">
                      {item.name}
                    </div>
                    <div className="text-[10px] font-extrabold text-[#7C3AED]">
                      {item.badge} • x{remaining}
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
              aria-label="Previous materials"
              className="flex h-6 w-7 cursor-pointer items-center justify-center rounded-lg border-2 border-[#4A3525] bg-violet-200 text-[#4A3525] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              aria-label="Next materials"
              className="flex h-6 w-7 cursor-pointer items-center justify-center rounded-lg border-2 border-[#4A3525] bg-violet-200 text-[#4A3525] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Discovery / Craft Result Modal */}
      {result && (
        <div
          onClick={clearApothecaryResult}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A3525]/55 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl border-4 border-b-8 border-[#4A3525] bg-gradient-to-b from-[#FFFBEB] via-violet-100 to-[#FDE68A] p-6 text-center shadow-2xl"
          >
            <div className="pointer-events-none absolute -left-8 -top-8 hidden sm:block">
              <PetSprite petId="cinnamon_bun" />
            </div>
            <div className="pointer-events-none absolute -right-8 -top-8 hidden sm:block">
              <CustomerCritterSprite critterId="owl" />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#4A3525] bg-[#7C3AED] px-3.5 py-1 text-xs font-extrabold text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
              <span>{result.isNewDiscovery ? 'First Discovery Bonus!' : 'Craft Complete!'}</span>
            </div>

            <div className="mt-3 flex items-center justify-center gap-1 text-[#F59E0B]">
              {Array.from({ length: result.stars || 4 }).map((_, idx) => (
                <Star key={idx} className="h-5 w-5 fill-current stroke-[#4A3525]" />
              ))}
            </div>

            <div className="mx-auto mt-3 flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] text-5xl shadow-md">
              {result.icon}
            </div>

            <div className="mt-2 inline-block rounded-full bg-violet-200 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-violet-950">
              {result.badge}
            </div>

            <h2 className="mt-1 font-display text-2xl font-extrabold text-[#4A3525]">
              {result.name}
            </h2>
            <p className="mt-1 text-xs font-bold text-[#4A3525]/80">{result.message}</p>

            <button
              type="button"
              onClick={clearApothecaryResult}
              className="mt-5 cursor-pointer rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#7C3AED] px-6 py-2.5 font-display text-sm font-bold text-white shadow-md hover:bg-violet-700"
            >
              Claim & Continue
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
