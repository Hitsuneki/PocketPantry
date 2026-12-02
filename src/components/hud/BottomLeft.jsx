import { useState } from 'react';
import { Backpack, BookOpen, Plus, X } from 'lucide-react';
import { useGame } from '../../context/useGame';
import IndexModal from '../stations/IndexModal';

export default function BottomLeft() {
  const { state, restockIngredient } = useGame();
  const [modal, setModal] = useState(null);
  const [invTab, setInvTab] = useState('ingredients');

  return (
    <>
      <div className="pointer-events-auto flex flex-col items-start gap-2">
        <button
          type="button"
          onClick={() => setModal('index')}
          className="flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-b-4 border-amber-950 bg-[#7C3AED] px-3 py-1.5 text-xs font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-violet-700"
        >
          <BookOpen className="h-4 w-4" />
          <span className="font-display">Index</span>
        </button>
        <button
          type="button"
          onClick={() => setModal('inventory')}
          className="flex cursor-pointer items-center gap-2.5 rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FDE68A] px-4 py-3 text-amber-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-[#F59E0B]/80"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-amber-900 bg-[#FFFBEB]">
            <Backpack className="h-5 w-5 text-[#EA580C]" />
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
                  <Backpack className="h-5 w-5 text-[#EA580C]" />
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

            <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-2xl border-2 border-amber-900/25 bg-[#FEF3C7] p-1">
              {[
                ['ingredients', 'Ingredients'],
                ['recipes', 'Recipes'],
                ['seeds', 'Seeds'],
                ['runes', 'Runes'],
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
