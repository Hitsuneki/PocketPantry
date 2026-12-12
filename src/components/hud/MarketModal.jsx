import { useState } from 'react';
import { Clock, Lock, Package, Sparkles, Store } from 'lucide-react';
import { useGame } from '../../context/useGame';
import { MarketKeeperMascot } from '../assets/IsometricSprites';
import GameArtIcon from '../assets/GameArtIcon';
import GameIcon from '../assets/GameIcon';
import CozyModal from '../ui/CozyModal';
import CozyGoldPill from '../ui/CozyGoldPill';
import CozySlidingTabs from '../ui/CozySlidingTabs';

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

  const [shelfTab, setShelfTab] = useState('daily');

  const market = state.market;
  if (!market) return null;

  const { capacities, usage } = storageInfo;
  const isStorageFull = usage.totalUsed >= capacities.total;
  const globalRemainingMs = Math.max(0, (market.nextGlobalRestockAt || now) - now);
  const refreshCost = market.refreshCost || 50;
  const canRefresh = state.player.gold >= refreshCost;
  const topInStockCount = market.topShelf.filter((s) => s.stock > 0).length;
  const bottomUnlockedCount = market.bottomShelf.filter((s) => s.unlocked).length;

  const tabs = [
    { id: 'daily', label: `Daily Crates (${topInStockCount}/${market.topShelf.length})`, icon: Store },
    { id: 'reserve', label: `Reserve Shelf (${bottomUnlockedCount}/${market.bottomShelf.length})`, icon: Package },
  ];

  return (
    <CozyModal
      onClose={onClose}
      pattern
      size="xl"
      title="Woodland Market"
      icon={<Store className="h-5 w-5 text-espresso" strokeWidth={2.3} />}
      bodyClassName="px-6 pb-7 sm:px-9 sm:pb-8"
      headerRight={
        <div className="flex items-center gap-2.5">
          <span
            title={
              isStorageFull
                ? 'Pantry is full — add storage or compost spoiled food'
                : `Pantry storage: ${usage.totalUsed} of ${capacities.total}`
            }
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
              isStorageFull ? 'bg-coral-soft text-coral' : 'bg-cream-light text-ink-soft'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span className="tabular-nums">
              {usage.totalUsed}/{capacities.total}
            </span>
            {isStorageFull && <span>· Full</span>}
          </span>
          <CozyGoldPill amount={state.player.gold} />
        </div>
      }
    >
      {/* Clean Navigation + Quiet Utility Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <CozySlidingTabs
          tabs={tabs}
          value={shelfTab}
          onChange={setShelfTab}
          variant="underline"
          ariaLabel="Market shelves"
        />

        <div className="flex flex-wrap items-center gap-3 pb-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-taupe">
            <Clock className="h-3.5 w-3.5 text-amber-ink" />
            <span>Restocks in</span>
            <span className="tabular-nums text-espresso">{formatTimer(globalRemainingMs)}</span>
          </span>

          <button
            type="button"
            onClick={refreshMarket}
            disabled={!canRefresh}
            title={
              canRefresh
                ? `Refresh all daily crates for ${refreshCost} Gold`
                : `Need ${refreshCost} Gold to refresh`
            }
            className={`cozy-pill px-4 py-2 text-xs ${
              canRefresh ? 'cozy-pill-honey' : 'cozy-pill-soft'
            }`}
          >
            <GameIcon name="utility-refresh" className="h-3.5 w-3.5" />
            <span>Refresh · {refreshCost}G</span>
          </button>
        </div>
      </div>

      {isStorageFull && (
        <div className="mt-4 rounded-2xl bg-coral-soft/85 px-4 py-2.5 text-xs font-extrabold text-coral">
          Your pantry storage is full ({usage.totalUsed}/{capacities.total}). Compost spoiled items or place more storage to hold extra crates.
        </div>
      )}

      {/* Airy Crate Grid */}
      <div className="mt-6">
        {shelfTab === 'daily' ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {market.topShelf.map((slot) => {
              const soldOut = slot.stock <= 0;
              const restockLeft = slot.restockAt ? Math.max(0, slot.restockAt - now) : 0;
              const canAfford = state.player.gold >= slot.price;
              const canInstantRestock = state.player.gold >= 20;

              return (
                <article
                  key={slot.slotId}
                  className={`flex flex-col justify-between rounded-[28px] p-6 transition ${
                    soldOut ? 'bg-cream-light/65' : 'bg-cream-light hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-cream text-3xl ${
                        soldOut ? 'opacity-45 grayscale-[0.4]' : ''
                      }`}
                    >
                      <GameArtIcon type={slot.itemType} id={slot.itemId} className="h-12 w-12" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-display text-base font-bold text-espresso">
                        {slot.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-bold text-taupe">
                        Bundle ×{slot.bundleQty} ·{' '}
                        <span className={soldOut ? 'text-coral' : 'text-sage-deep'}>
                          {soldOut ? 'Sold out' : `${slot.stock} left`}
                        </span>
                      </p>
                      {soldOut && (
                        <p className="mt-1 text-[11px] font-extrabold tabular-nums text-amber-ink">
                          Returns in {formatTimer(restockLeft)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-5">
                    {soldOut ? (
                      <button
                        type="button"
                        onClick={() => instantRestockMarketSlot('topShelf', slot.slotId)}
                        title={
                          canInstantRestock
                            ? 'Restock this crate immediately for 20 Gold'
                            : 'Need 20 Gold for instant restock'
                        }
                        className={`cozy-pill w-full py-2.5 text-xs ${
                          canInstantRestock ? 'cozy-pill-honey' : 'cozy-pill-soft'
                        }`}
                      >
                        Restock Now · 20G
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => buyMarketItem('topShelf', slot.slotId)}
                        title={
                          !canAfford
                            ? `Need ${slot.price} Gold`
                            : `Buy ×${slot.bundleQty} ${slot.name} for ${slot.price} Gold`
                        }
                        className={`cozy-pill w-full py-2.5 text-xs ${
                          canAfford ? 'cozy-pill-dark' : 'cozy-pill-soft'
                        }`}
                      >
                        <GameIcon name="gold" className="h-3.5 w-3.5" />
                        <span className="tabular-nums">Buy · {slot.price}G</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {market.bottomShelf.map((slot) => {
              if (!slot.unlocked) {
                const canUnlock = state.player.gold >= slot.unlockCost;
                return (
                  <article
                    key={slot.slotId}
                    className="flex flex-col justify-between rounded-[28px] border-2 border-dashed border-dotted-line bg-cream-light/55 p-6"
                  >
                    <div className="flex items-center gap-4">
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-slot text-taupe">
                        <Lock className="h-6 w-6" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-espresso">
                          Reserve Crate
                        </h3>
                        <p className="mt-0.5 text-xs font-bold text-taupe">
                          Unlock a permanent bonus supply slot
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canUnlock}
                      onClick={() => unlockMarketSlot(slot.slotId)}
                      title={
                        canUnlock
                          ? `Unlock permanent crate for ${slot.unlockCost.toLocaleString()} Gold`
                          : `Need ${slot.unlockCost.toLocaleString()} Gold to unlock`
                      }
                      className={`cozy-pill mt-5 w-full py-2.5 text-xs ${
                        canUnlock ? 'cozy-pill-honey' : 'cozy-pill-soft'
                      }`}
                    >
                      Unlock Crate · {slot.unlockCost.toLocaleString()}G
                    </button>
                  </article>
                );
              }

              const soldOut = slot.stock <= 0;
              const canAfford = state.player.gold >= slot.price;
              return (
                <article
                  key={slot.slotId}
                  className={`flex flex-col justify-between rounded-[28px] p-6 transition ${
                    soldOut ? 'bg-cream-light/65' : 'bg-cream-light hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-cream text-3xl ${
                        soldOut ? 'opacity-45 grayscale-[0.4]' : ''
                      }`}
                    >
                      <GameArtIcon type={slot.itemType} id={slot.itemId} className="h-12 w-12" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-display text-base font-bold text-espresso">
                        {slot.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-bold text-taupe">
                        Bundle ×{slot.bundleQty} ·{' '}
                        <span className={soldOut ? 'text-coral' : 'text-sage-deep'}>
                          {soldOut ? 'Restocking soon' : `${slot.stock} left`}
                        </span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={soldOut || !canAfford}
                    onClick={() => buyMarketItem('bottomShelf', slot.slotId)}
                    className={`cozy-pill mt-5 w-full py-2.5 text-xs ${
                      !soldOut && canAfford ? 'cozy-pill-dark' : 'cozy-pill-soft'
                    }`}
                  >
                    {soldOut ? (
                      <span>Restocking…</span>
                    ) : (
                      <>
                        <GameIcon name="gold" className="h-3.5 w-3.5" />
                        <span className="tabular-nums">Buy · {slot.price}G</span>
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Quiet Mascot Footer */}
      <div className="mt-7 flex items-center justify-between gap-4 rounded-[26px] bg-cream-light/70 px-6 py-3">
        <div className="flex items-center gap-3 text-xs font-bold text-taupe">
          <Sparkles className="h-4 w-4 shrink-0 text-amber-ink" />
          <span>
            &ldquo;Fresh ingredients, garden seeds, and starter runes arrive every restock cycle.&rdquo;
          </span>
        </div>
        <div className="hidden shrink-0 scale-75 sm:block">
          <MarketKeeperMascot />
        </div>
      </div>
    </CozyModal>
  );
}
