import { useState } from 'react';
import { ChevronDown, ChevronUp, FlaskConical, Play, RotateCcw, Sparkles, Star } from 'lucide-react';
import { useGame } from '../../context/useGame';
import {
  AlchemyAnvilCauldronSvg,
  CustomerCritterSprite,
  PetSprite,
} from '../assets/IsometricSprites';

const EMPTY_SLOTS = [null, null, null, null, null, null];
const PAGE_SIZE = 5;

function ArcaneSlotCard({ index, item, onRemove }) {
  return (
    <button
      type="button"
      onClick={() => item && onRemove(index)}
      disabled={!item}
      className={`relative flex h-20 w-24 flex-col items-center justify-center rounded-3xl border-2 border-b-4 p-1.5 text-center transition sm:h-22 sm:w-28 ${
        item
          ? 'cursor-pointer border-[#4A3525] bg-[#FFFBEB] shadow-md hover:-translate-y-0.5 hover:bg-violet-100'
          : 'border-dashed border-violet-900/50 bg-[#F3EAD8]/90'
      }`}
    >
      {/* Ear-topped rune frame */}
      <span className="pointer-events-none absolute -top-2 left-3.5 h-3 w-3.5 rounded-t-full border-2 border-b-0 border-[#4A3525] bg-violet-400" />
      <span className="pointer-events-none absolute -top-2 right-3.5 h-3 w-3.5 rounded-t-full border-2 border-b-0 border-[#4A3525] bg-violet-400" />

      <span className="text-[9px] font-extrabold uppercase text-violet-900/65">
        Rune {index + 1}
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

export default function ApothecaryView() {
  const { state, synthesizeApothecary, clearApothecaryResult } = useGame();
  const [slots, setSlots] = useState(EMPTY_SLOTS);
  const [page, setPage] = useState(0);

  const slottedItems = slots.filter(Boolean);
  const counts = slottedItems.reduce((result, id) => {
    result[id] = (result[id] || 0) + 1;
    return result;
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
    setSlots((current) => current.map((slot, index) => (index === openIndex ? itemId : slot)));
  };

  const removeItem = (index) => {
    setSlots((current) => current.map((slot, slotIndex) => (slotIndex === index ? null : slot)));
  };

  const result = state.lastApothecaryResult;

  return (
    <section className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-[radial-gradient(ellipse_at_top,#ddd6fe_0%,#f3ead8_50%,#fde68a_100%)] px-6 pb-20 pt-16 sm:px-20 sm:pb-22 sm:pt-20">
      {/* Compact Header Pill */}
      <header className="flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#4A3525] bg-[#FFFBEB] px-3 py-1 text-xs font-extrabold text-[#7C3AED] shadow-sm">
          <FlaskConical className="h-3.5 w-3.5" />
          <span className="font-display">Twilight Alchemy Anvil</span>
        </div>
      </header>

      {/* Center Stage: 3 Left Slots — Alchemy Anvil Cauldron — 3 Right Slots */}
      <div className="flex flex-col items-center justify-center">
        <div className="flex items-center justify-center gap-3 sm:gap-7">
          {/* Left Flank: 3 Slots */}
          <div className="flex flex-col gap-2.5">
            {[0, 1, 2].map((idx) => {
              const item = slots[idx]
                ? materials.find((e) => e.id === slots[idx])
                : null;
              return (
                <ArcaneSlotCard
                  key={idx}
                  index={idx}
                  item={item}
                  onRemove={removeItem}
                />
              );
            })}
          </div>

          {/* Center Vessel: Fantasy Forge Anvil / Alchemy Cauldron */}
          <div className="flex flex-col items-center">
            <AlchemyAnvilCauldronSvg brewing={slottedItems.length >= 2} />

            {/* Action Pills Directly Below Vessel */}
            <div className="mt-1 flex items-center gap-3">
              <button
                type="button"
                disabled={slottedItems.length < 2}
                onClick={() => {
                  synthesizeApothecary(slottedItems);
                  setSlots(EMPTY_SLOTS);
                }}
                className={`flex items-center gap-1.5 rounded-full border-2 border-[#4A3525] px-5 py-2 text-xs font-extrabold shadow-md transition sm:text-sm ${
                  slottedItems.length >= 2
                    ? 'cursor-pointer border-b-4 bg-[#C86D51] text-white hover:bg-orange-700'
                    : 'cursor-not-allowed bg-stone-200 text-stone-500'
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Start</span>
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
                <span>Remove All</span>
              </button>
            </div>
          </div>

          {/* Right Flank: 3 Slots */}
          <div className="flex flex-col gap-2.5">
            {[3, 4, 5].map((idx) => {
              const item = slots[idx]
                ? materials.find((e) => e.id === slots[idx])
                : null;
              return (
                <ArcaneSlotCard
                  key={idx}
                  index={idx}
                  item={item}
                  onRemove={removeItem}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Single Horizontal Bottom Material Ribbon with Up/Down Pagination Arrows */}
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

          {/* Up / Down Pagination Arrows on Far Right */}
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

      {/* Radiant Discovery Celebration Overlay */}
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
              <span>{result.isNewDiscovery ? 'New Discovery!' : 'Synthesis Complete!'}</span>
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
