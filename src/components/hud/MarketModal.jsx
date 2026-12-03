import { Clock, Lock, RefreshCw, Sparkles, X } from 'lucide-react';
import { useGame } from '../../context/useGame';
import { MarketKeeperMascot } from '../assets/IsometricSprites';
import GameIcon from '../assets/GameIcon';

function formatTimer(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export default function MarketModal({ onClose }) {
  const {
    state,
    now,
    storageInfo,
    buyMarketItem,
    refreshMarket,
    instantRestockMarketSlot,
    unlockMarketSlot,
  } = useGame();

  const market = state.market;
  if (!market) return null;

  const { capacities, usage } = storageInfo;
  const isStorageFull = usage.totalUsed >= capacities.total;
  const globalRemainingMs = Math.max(0, (market.nextGlobalRestockAt || now) - now);
  const refreshCost = market.refreshCost || 50;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#4A3525]/50 p-3 backdrop-blur-[2px]">
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-4 border-b-8 border-[#4A3525] bg-[#F3EAD8] shadow-2xl">
        {/* Striped Awning Header */}
        <div
          className="relative border-b-4 border-[#4A3525] px-5 pb-3 pt-4"
          style={{
            background:
              'repeating-linear-gradient(90deg, #C86D51 0px, #C86D51 28px, #FFFBEB 28px, #FFFBEB 56px)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB]/95 px-4 py-2.5 shadow-md">
            <div className="flex items-center gap-3">
              <span className="font-display text-2xl font-extrabold tracking-wider text-[#C86D51]">
                MARKET
              </span>
              <span
                className={`flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${
                  isStorageFull
                    ? 'border-rose-700 bg-rose-100 text-rose-800'
                    : 'border-[#4A3525]/40 bg-[#F3EAD8] text-[#4A3525]'
                }`}
              >
                <GameIcon name="stash" className="h-3.5 w-3.5" />
                {usage.totalUsed}/{capacities.total}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 rounded-full border border-[#4A3525]/35 bg-[#FDE68A]/70 px-3 py-1 text-xs font-extrabold text-[#4A3525]">
                <Clock className="h-3.5 w-3.5 text-[#C86D51]" />
                New stock in: {formatTimer(globalRemainingMs)}
              </span>

              <button
                type="button"
                onClick={refreshMarket}
                disabled={state.player.gold < refreshCost}
                className={`flex items-center gap-1.5 rounded-xl border-2 border-[#4A3525] px-3 py-1 text-xs font-extrabold transition ${
                  state.player.gold >= refreshCost
                    ? 'cursor-pointer border-b-4 bg-[#D99B52] text-[#4A3525] hover:bg-amber-400'
                    : 'cursor-not-allowed bg-stone-200 text-stone-500'
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh ({refreshCost} Gold)</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl border-2 border-[#4A3525] bg-[#F3EAD8] p-1.5 text-[#4A3525] hover:bg-[#FDE68A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Wooden Shelves Grid */}
        <div className="relative flex-1 overflow-y-auto p-4 sm:p-5">
          {/* Row 1: Top Shelf Slots */}
          <div className="rounded-2xl border-2 border-[#4A3525] bg-[#D99B52]/30 p-3 shadow-inner">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#4A3525]">
                Top Wooden Shelf • Ingredients, Seeds & Basic Runes
              </h3>
              <span className="text-[11px] font-extrabold text-[#4A3525]">
                Your Gold: {state.player.gold.toLocaleString()}G
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {market.topShelf.map((slot) => {
                const soldOut = slot.stock <= 0;
                const restockLeft = slot.restockAt ? Math.max(0, slot.restockAt - now) : 0;
                const canAfford = state.player.gold >= slot.price;

                return (
                  <div
                    key={slot.slotId}
                    className="flex flex-col justify-between rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB] p-2.5 text-center shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-extrabold">
                        <span className="rounded-md bg-[#F3EAD8] px-1.5 py-0.5 text-[#4A3525]">
                          x{slot.bundleQty}
                        </span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 ${
                            soldOut
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          Stock {slot.stock}
                        </span>
                      </div>

                      <div className="my-2 text-3xl">{slot.icon}</div>
                      <div className="line-clamp-2 min-h-[30px] font-display text-xs font-bold text-[#4A3525]">
                        {slot.name}
                      </div>
                    </div>

                    {soldOut ? (
                      <button
                        type="button"
                        onClick={() => instantRestockMarketSlot('topShelf', slot.slotId)}
                        className="mt-2 w-full cursor-pointer rounded-xl border-2 border-[#4A3525] bg-[#FDE68A] px-2 py-1.5 text-[10px] font-extrabold text-[#4A3525] hover:bg-[#D99B52]"
                      >
                        Restock {formatTimer(restockLeft)} (20G)
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => buyMarketItem('topShelf', slot.slotId)}
                        className={`mt-2 flex w-full items-center justify-center gap-1 rounded-xl border-2 border-[#4A3525] px-2 py-1.5 text-xs font-extrabold transition ${
                          canAfford
                            ? 'cursor-pointer border-b-4 bg-[#8EA276] text-white hover:bg-[#4F6D4E]'
                            : 'cursor-not-allowed bg-stone-200 text-stone-500'
                        }`}
                      >
                        <GameIcon name="gold" className="h-3.5 w-3.5" />
                        <span>{slot.price}G</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {/* Wooden Shelf Plank Accent */}
            <div className="mt-2.5 h-3 w-full rounded-lg border-2 border-[#4A3525] bg-[#D99B52]" />
          </div>

          {/* Row 2: Bottom Expansion Shelf + Shopkeeper Mascot */}
          <div className="mt-3.5 grid items-end gap-3 lg:grid-cols-[1fr_210px]">
            <div className="rounded-2xl border-2 border-[#4A3525] bg-[#D99B52]/30 p-3 shadow-inner">
              <h3 className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-[#4A3525]">
                Bottom Reserve Shelf • Permanent Expansion Slots
              </h3>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {market.bottomShelf.map((slot) => {
                  if (!slot.unlocked) {
                    const canUnlock = state.player.gold >= slot.unlockCost;
                    return (
                      <div
                        key={slot.slotId}
                        className="flex flex-col items-center justify-between rounded-2xl border-2 border-dashed border-[#4A3525]/55 bg-[#F3EAD8] p-3 text-center"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#4A3525]/40 bg-[#FFFBEB] text-[#4A3525]/70">
                          <Lock className="h-5 w-5" />
                        </div>
                        <div className="mt-1.5 font-display text-xs font-bold text-[#4A3525]">
                          Locked Crate
                        </div>
                        <button
                          type="button"
                          disabled={!canUnlock}
                          onClick={() => unlockMarketSlot(slot.slotId)}
                          className={`mt-2 w-full rounded-xl border-2 border-[#4A3525] px-2 py-1.5 text-[11px] font-extrabold transition ${
                            canUnlock
                              ? 'cursor-pointer border-b-4 bg-[#D99B52] text-[#4A3525] hover:bg-amber-400'
                              : 'cursor-not-allowed bg-stone-200 text-stone-500'
                          }`}
                        >
                          Buy Slot ({slot.unlockCost.toLocaleString()}G)
                        </button>
                      </div>
                    );
                  }

                  const soldOut = slot.stock <= 0;
                  const canAfford = state.player.gold >= slot.price;
                  return (
                    <div
                      key={slot.slotId}
                      className="flex flex-col justify-between rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB] p-2.5 text-center shadow-sm"
                    >
                      <div>
                        <div className="flex justify-between text-[10px] font-extrabold">
                          <span className="rounded bg-[#F3EAD8] px-1.5 py-0.5">
                            x{slot.bundleQty}
                          </span>
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">
                            {slot.stock} left
                          </span>
                        </div>
                        <div className="my-1.5 text-2xl">{slot.icon}</div>
                        <div className="font-display text-xs font-bold text-[#4A3525]">
                          {slot.name}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={soldOut || !canAfford}
                        onClick={() => buyMarketItem('bottomShelf', slot.slotId)}
                        className="mt-2 w-full cursor-pointer rounded-xl border-2 border-b-4 border-[#4A3525] bg-[#8EA276] px-2 py-1 text-xs font-extrabold text-white hover:bg-[#4F6D4E] disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500"
                      >
                        {soldOut ? 'Restocking...' : `${slot.price}G`}
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2.5 h-3 w-full rounded-lg border-2 border-[#4A3525] bg-[#D99B52]" />
            </div>

            {/* Bottom-Right Shopkeeper Critter Mascot */}
            <div className="hidden flex-col items-center justify-end lg:flex">
              <div className="mb-1 rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB] px-3 py-1.5 text-center text-[11px] font-extrabold text-[#4A3525] shadow-sm">
                <Sparkles className="mr-1 inline h-3 w-3 text-[#C86D51]" />
                Fresh woodland crates daily!
              </div>
              <MarketKeeperMascot />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
