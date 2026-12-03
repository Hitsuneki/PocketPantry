import { useState } from 'react';
import { Plus, Snowflake, Trash2, X } from 'lucide-react';
import { useGame } from '../../context/useGame';
import IndexModal from '../stations/IndexModal';
import GameIcon from '../assets/GameIcon';

function formatSpoilCountdown(expiresAt, now) {
  if (!expiresAt) return '';
  const secs = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export default function BottomLeft() {
  const {
    state,
    now,
    storageInfo,
    restockIngredient,
    moveIngredientStorage,
    compostSpoiledFood,
  } = useGame();
  const [modal, setModal] = useState(null);
  const [invTab, setInvTab] = useState('ingredients');
  const [storageView, setStorageView] = useState('all');

  const { capacities, usage } = storageInfo;
  const spoiledItems = state.inventory.spoiled || [];

  return (
    <>
      <div className="pointer-events-auto flex flex-col items-start gap-2">
        <button
          type="button"
          onClick={() => setModal('index')}
          className="flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-b-4 border-amber-950 bg-[#7C3AED] px-3 py-1.5 text-xs font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-violet-700"
        >
          <GameIcon name="recipes" className="h-4 w-4" />
          <span className="font-display">Index</span>
        </button>
        <button
          type="button"
          onClick={() => setModal('inventory')}
          className="flex cursor-pointer items-center gap-2.5 rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FDE68A] px-4 py-3 text-amber-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-[#F59E0B]/80"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-amber-900 bg-[#FFFBEB]">
            <GameIcon name="ingredients" className="h-5 w-5" />
          </div>
          <div className="text-left">
            <div className="font-display text-sm font-bold leading-tight">Inventory</div>
            <div className="text-[11px] font-bold text-amber-900/80">Satchel & Recipes</div>
          </div>
        </button>
      </div>

      {modal === 'inventory' && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-amber-950/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-xl rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FFFBEB] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b-2 border-amber-900/15 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-amber-900 bg-[#FEF3C7]">
                  <GameIcon name="ingredients" className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-amber-950">Forager&apos;s Satchel</h2>
                  <p className="text-xs font-semibold text-amber-800">Ingredients, recipes, seeds, and runes</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close Inventory"
                className="cursor-pointer rounded-xl border-2 border-amber-900 bg-[#FEF3C7] p-1.5 text-amber-900 hover:bg-[#FDE68A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-5 gap-1.5 rounded-2xl border-2 border-amber-900/25 bg-[#FEF3C7] p-1">
              {[
                ['ingredients', 'Ingredients'],
                ['recipes', 'Recipes'],
                ['seeds', 'Seeds'],
                ['runes', 'Runes'],
                ['storage', 'Storage'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setInvTab(key)}
                  className={`cursor-pointer rounded-xl px-2 py-1.5 text-xs font-extrabold transition ${
                    invTab === key
                      ? 'border-2 border-amber-900 bg-[#FDE68A] text-amber-950 shadow-sm'
                      : 'text-amber-800 hover:bg-[#FFFBEB]/60'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="cozy-scroll mt-4 max-h-[min(55vh,380px)] overflow-y-auto pr-1">
              {invTab === 'ingredients' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {state.inventory.ingredients.map((item) => (
                    <div key={item.id} className="flex items-center justify-between rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7]/80 p-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-900/30 bg-[#FFFBEB] text-xl">{item.icon}</span>
                        <div>
                          <div className="font-display text-sm font-bold text-amber-950">{item.name}</div>
                          <div className="text-[11px] font-bold text-amber-800">{item.category || item.rarity}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-xl border-2 border-amber-900 bg-[#FDE68A] px-2 py-0.5 text-xs font-extrabold text-amber-950">x{item.qty}</span>
                        <button
                          type="button"
                          title="Buy +3 for 18 Gold"
                          onClick={() => restockIngredient(item.id)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl border-2 border-amber-900 bg-[#10B981] text-white transition hover:bg-emerald-600"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {invTab === 'storage' && (
                (() => {
                  const ingredients = (state.inventory.ingredients || []).filter((i) => (i.qty || 0) > 0);
                  const visible = ingredients.filter((item) => {
                    if (storageView === 'satchel') return !item.storage || item.storage === 'satchel';
                    if (storageView === 'fridge') return item.storage === 'fridge';
                    if (storageView === 'dry') return item.storage === 'basket' || item.storage === 'pantry';
                    return true;
                  });
                  const visibleSpoiled = spoiledItems.filter((sp) => {
                    if (storageView === 'satchel') return !sp.storage || sp.storage === 'satchel';
                    if (storageView === 'fridge') return sp.storage === 'fridge';
                    if (storageView === 'dry') return sp.storage === 'basket' || sp.storage === 'pantry';
                    return true;
                  });

                  const storageLabelMap = {
                    fridge: 'Refrigerator',
                    basket: 'Woven Basket',
                    pantry: 'Pantry Crate',
                    satchel: 'Satchel',
                  };

                  return (
                    <div className="space-y-2.5">
                      {/* Total Capacity Summary Banner */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-900/35 bg-[#FDE68A]/55 px-3 py-2 text-[11px] font-extrabold text-amber-950">
                        <span>
                          Total Storage: {usage.totalUsed} / {capacities.total}
                        </span>
                        <span className="flex flex-wrap gap-2 text-[10px]">
                          <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-sky-900">
                            Fridge {usage.fridge}/{capacities.fridge}
                          </span>
                          <span className="rounded-md bg-[#FFFBEB] px-1.5 py-0.5 text-amber-900">
                            Basket {usage.basket}/{capacities.basket}
                          </span>
                          <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-amber-900">
                            Pantry {usage.pantry}/{capacities.pantry}
                          </span>
                        </span>
                      </div>

                      {/* Storage Filter Pills */}
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          ['all', 'All'],
                          ['satchel', `Satchel (${usage.satchel})`],
                          ['fridge', `Refrigerator (${usage.fridge} / ${capacities.fridge})`],
                          ['dry', `Baskets & Dry (${usage.dry} / ${capacities.dry})`],
                        ].map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setStorageView(key)}
                            className={`cursor-pointer rounded-xl border-2 border-amber-900/40 px-2.5 py-1 text-[10px] font-extrabold transition ${
                              storageView === key ? 'bg-[#FDE68A] text-amber-950' : 'bg-[#FEF3C7] text-amber-900'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      {/* Spoiled Items + Compost Action */}
                      {spoiledItems.length > 0 && (
                        <div className="space-y-2 rounded-2xl border-2 border-rose-900/50 bg-rose-50 p-2.5">
                          {visibleSpoiled.map((sp) => (
                            <div key={sp.id} className="flex items-center justify-between gap-2 rounded-xl border border-rose-900/30 bg-white px-2.5 py-1.5">
                              <div className="flex items-center gap-2">
                                <span className="text-xl">{sp.icon}</span>
                                <div>
                                  <div className="font-display text-xs font-bold text-rose-950">
                                    {sp.name} ×{sp.qty}
                                  </div>
                                  <span className="text-[10px] font-bold text-rose-700">
                                    In {storageLabelMap[sp.storage] || 'Basket'} • Blocking {sp.qty} slots
                                  </span>
                                </div>
                              </div>
                              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[9px] font-extrabold text-white">
                                Spoiled
                              </span>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={compostSpoiledFood}
                            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-b-4 border-rose-950 bg-rose-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Compost Spoiled (Free {usage.spoiled} Slots)</span>
                          </button>
                        </div>
                      )}

                      {visible.length === 0 && visibleSpoiled.length === 0 ? (
                        <div className="rounded-2xl border-2 border-dashed border-amber-900/30 bg-[#FEF3C7]/60 p-4 text-center text-xs font-bold text-amber-900/75">
                          No ingredients stored in this section.
                        </div>
                      ) : (
                        visible.map((item) => {
                          const freshness = item.freshness ?? 100;
                          const inFridge = item.storage === 'fridge';
                          const badge = inFridge
                            ? 'Chilled · Safe'
                            : item.requiresCold
                              ? freshness < 35
                                ? `Expiring Soon (${formatSpoilCountdown(item.expiresAt, now)})`
                                : `Fresh (${formatSpoilCountdown(item.expiresAt, now)})`
                              : 'Shelf-Stable';

                          return (
                            <div
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7]/85 p-3"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="text-2xl">{item.icon}</span>
                                <div>
                                  <div className="font-display text-sm font-bold text-amber-950">
                                    {item.name} ×{item.qty}
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-1">
                                    <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-900">
                                      {storageLabelMap[item.storage] || 'Satchel'}
                                    </span>
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                                        inFridge
                                          ? 'bg-sky-100 text-sky-900'
                                          : item.requiresCold && freshness < 35
                                            ? 'bg-amber-300 text-amber-950'
                                            : 'bg-emerald-100 text-emerald-800'
                                      }`}
                                    >
                                      {inFridge && <Snowflake className="mr-0.5 inline h-2.5 w-2.5" />}
                                      {badge}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap gap-1">
                                {item.storage !== 'fridge' && (
                                  <button
                                    type="button"
                                    onClick={() => moveIngredientStorage(item.id, 'fridge')}
                                    className="cursor-pointer rounded-lg border border-amber-900 bg-sky-100 px-2 py-1 text-[10px] font-extrabold text-sky-950 hover:bg-sky-200"
                                  >
                                    Move to Fridge
                                  </button>
                                )}
                                {item.storage !== 'basket' && (
                                  <button
                                    type="button"
                                    onClick={() => moveIngredientStorage(item.id, 'basket')}
                                    className="cursor-pointer rounded-lg border border-amber-900 bg-[#FDE68A] px-2 py-1 text-[10px] font-extrabold text-amber-950 hover:bg-amber-300"
                                  >
                                    Move to Basket
                                  </button>
                                )}
                                {item.storage !== 'pantry' && (
                                  <button
                                    type="button"
                                    onClick={() => moveIngredientStorage(item.id, 'pantry')}
                                    className="cursor-pointer rounded-lg border border-amber-900 bg-[#FFFBEB] px-2 py-1 text-[10px] font-extrabold text-amber-950 hover:bg-amber-100"
                                  >
                                    Move to Pantry
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  );
                })()
              )}

              {invTab === 'recipes' && (
                <div className="space-y-2.5">
                  {state.recipes.filter((recipe) => recipe.unlocked).map((recipe) => (
                    <div key={recipe.id} className="flex items-center justify-between rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7]/80 p-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-900/30 bg-[#FFFBEB] text-2xl">{recipe.emoji}</span>
                        <div>
                          <div className="font-display text-sm font-bold text-amber-950">{recipe.name}</div>
                          <div className="text-xs text-amber-900/80">{recipe.description}</div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-xl border border-amber-900/40 bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-extrabold uppercase text-[#EA580C]">
                        {recipe.appliance.replaceAll('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {invTab === 'seeds' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {state.inventory.seeds.map((seed) => (
                    <div key={seed.id} className="flex items-center justify-between rounded-2xl border-2 border-emerald-800/30 bg-emerald-50 p-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-800/20 bg-white text-xl">{seed.icon}</span>
                        <div>
                          <div className="font-display text-sm font-bold text-emerald-950">{seed.name}</div>
                          <div className="text-[11px] font-semibold text-emerald-800">{seed.note}</div>
                        </div>
                      </div>
                      <span className="rounded-xl border-2 border-emerald-900 bg-emerald-200 px-2 py-0.5 text-xs font-extrabold text-emerald-950">x{seed.qty}</span>
                    </div>
                  ))}
                </div>
              )}

              {invTab === 'runes' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {state.inventory.runes.map((rune) => (
                    <div key={rune.id} className="flex items-center justify-between rounded-2xl border-2 border-violet-900/30 bg-violet-50 p-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-900/20 bg-white text-xl">{rune.icon}</span>
                        <div>
                          <div className="font-display text-sm font-bold text-violet-950">{rune.name}</div>
                          <div className="text-[11px] font-semibold text-violet-800">{rune.note}</div>
                        </div>
                      </div>
                      <span className="rounded-xl border-2 border-violet-900 bg-violet-200 px-2 py-0.5 text-xs font-extrabold text-violet-950">x{rune.qty}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <IndexModal open={modal === 'index'} onClose={() => setModal(null)} />
    </>
  );
}
