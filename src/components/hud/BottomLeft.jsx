import { useState } from 'react';
import { Backpack, BookOpen, Lock, Plus, Sparkles, Unlock, X } from 'lucide-react';
import { PLACEABLE_CATALOG } from '../../data/seedData';
import { useGame } from '../../context/useGame';

export default function BottomLeft() {
  const { state, unlockRecipe, restockIngredient } = useGame();
  const [modal, setModal] = useState(null); // 'inventory' | 'index' | null
  const [invTab, setInvTab] = useState('ingredients'); // 'ingredients' | 'recipes' | 'seeds' | 'runes'
  const [indexTab, setIndexTab] = useState('recipes'); // 'recipes' | 'catalog' | 'pets'

  const unlockedRecipes = state.recipes.filter((r) => r.unlocked);

  return (
    <>
      {/* Stacked Index (smaller, top) + Inventory Satchel (larger, bottom) */}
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

      {/* Inventory Satchel Modal */}
      {modal === 'inventory' && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-amber-950/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-xl rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FFFBEB] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b-2 border-amber-900/15 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-amber-900 bg-[#FEF3C7]">
                  <Backpack className="h-5 w-5 text-[#EA580C]" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-amber-950">
                    Forager&apos;s Satchel
                  </h2>
                  <p className="text-xs font-semibold text-amber-800">
                    Ingredients, unlocked recipes, seeds, and woodland runes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="cursor-pointer rounded-xl border-2 border-amber-900 bg-[#FEF3C7] p-1.5 text-amber-900 hover:bg-[#FDE68A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Category Tabs */}
            <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-2xl border-2 border-amber-900/25 bg-[#FEF3C7] p-1">
              {[
                { key: 'ingredients', label: 'Ingredients' },
                { key: 'recipes', label: 'Recipes' },
                { key: 'seeds', label: 'Seeds' },
                { key: 'runes', label: 'Runes' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setInvTab(t.key)}
                  className={`cursor-pointer rounded-xl px-2 py-1.5 text-xs font-extrabold transition ${
                    invTab === t.key
                      ? 'border-2 border-amber-900 bg-[#FDE68A] text-amber-950 shadow-sm'
                      : 'text-amber-800 hover:bg-[#FFFBEB]/60'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="cozy-scroll mt-4 max-h-[340px] overflow-y-auto pr-1">
              {invTab === 'ingredients' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {state.inventory.ingredients.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7]/80 p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-900/30 bg-[#FFFBEB] text-xl">
                          {item.icon}
                        </span>
                        <div>
                          <div className="font-display text-sm font-bold text-amber-950">
                            {item.name}
                          </div>
                          <div className="text-[11px] font-bold text-amber-800">{item.rarity}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-xl border-2 border-amber-900 bg-[#FDE68A] px-2 py-0.5 text-xs font-extrabold text-amber-950">
                          x{item.qty}
                        </span>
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
                  {unlockedRecipes.map((recipe) => (
                    <div
                      key={recipe.id}
                      className="flex items-center justify-between rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7]/80 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-900/30 bg-[#FFFBEB] text-2xl">
                          {recipe.emoji}
                        </span>
                        <div>
                          <div className="font-display text-sm font-bold text-amber-950">
                            {recipe.name}
                          </div>
                          <div className="text-xs text-amber-900/80">{recipe.description}</div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-xl border border-amber-900/40 bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-extrabold uppercase text-[#EA580C]">
                        {recipe.appliance.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {invTab === 'seeds' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {state.inventory.seeds.map((seed) => (
                    <div
                      key={seed.id}
                      className="flex items-center justify-between rounded-2xl border-2 border-emerald-800/30 bg-emerald-50 p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-800/20 bg-white text-xl">
                          {seed.icon}
                        </span>
                        <div>
                          <div className="font-display text-sm font-bold text-emerald-950">
                            {seed.name}
                          </div>
                          <div className="text-[11px] font-semibold text-emerald-800">
                            {seed.note}
                          </div>
                        </div>
                      </div>
                      <span className="rounded-xl border-2 border-emerald-900 bg-emerald-200 px-2 py-0.5 text-xs font-extrabold text-emerald-950">
                        x{seed.qty}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {invTab === 'runes' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {state.inventory.runes.map((rune) => (
                    <div
                      key={rune.id}
                      className="flex items-center justify-between rounded-2xl border-2 border-violet-900/30 bg-violet-50 p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-900/20 bg-white text-xl">
                          {rune.icon}
                        </span>
                        <div>
                          <div className="font-display text-sm font-bold text-violet-950">
                            {rune.name}
                          </div>
                          <div className="text-[11px] font-semibold text-violet-800">
                            {rune.note}
                          </div>
                        </div>
                      </div>
                      <span className="rounded-xl border-2 border-violet-900 bg-violet-200 px-2 py-0.5 text-xs font-extrabold text-violet-950">
                        x{rune.qty}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Twilight Amethyst Index Modal */}
      {modal === 'index' && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-amber-950/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-xl rounded-3xl border-2 border-b-4 border-amber-950 bg-[#FFFBEB] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b-2 border-violet-900/15 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-amber-950 bg-[#7C3AED] text-white">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-amber-950">
                    Almanac & Recipe Index
                  </h2>
                  <p className="text-xs font-semibold text-violet-800">
                    {unlockedRecipes.length}/{state.recipes.length} Recipes Discovered
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="cursor-pointer rounded-xl border-2 border-amber-900 bg-[#FEF3C7] p-1.5 text-amber-900 hover:bg-[#FDE68A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl border-2 border-violet-900/20 bg-violet-100/70 p-1">
              {[
                { key: 'recipes', label: 'Recipes' },
                { key: 'catalog', label: 'Café Catalog' },
                { key: 'pets', label: 'Critter Pets' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setIndexTab(t.key)}
                  className={`cursor-pointer rounded-xl px-2 py-1.5 text-xs font-extrabold transition ${
                    indexTab === t.key
                      ? 'border-2 border-amber-950 bg-[#7C3AED] text-white shadow-sm'
                      : 'text-violet-950 hover:bg-white/60'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="cozy-scroll mt-4 max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
              {indexTab === 'recipes' &&
                state.recipes.map((recipe) => (
                  <div
                    key={recipe.id}
                    className={`flex items-center justify-between rounded-2xl border-2 p-3 ${
                      recipe.unlocked
                        ? 'border-amber-900/40 bg-[#FEF3C7]/80'
                        : 'border-violet-900/30 bg-violet-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-900/30 bg-[#FFFBEB] text-2xl">
                        {recipe.emoji}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-amber-950">
                            {recipe.name}
                          </span>
                          <span className="rounded-md bg-amber-900/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                            {recipe.appliance.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-amber-900/80">
                          {recipe.goldReward}G • {recipe.xpReward} XP • {recipe.repReward} Rep ({recipe.durationSec}s)
                        </p>
                      </div>
                    </div>
                    {recipe.unlocked ? (
                      <span className="flex items-center gap-1 rounded-xl border border-emerald-700/40 bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800">
                        <Unlock className="h-3.5 w-3.5" />
                        Unlocked
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => unlockRecipe(recipe.id)}
                        className="flex cursor-pointer items-center gap-1 rounded-xl border-2 border-b-4 border-amber-950 bg-[#7C3AED] px-2.5 py-1 text-xs font-extrabold text-white hover:bg-violet-700"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Unlock (70G)</span>
                      </button>
                    )}
                  </div>
                ))}

              {indexTab === 'catalog' &&
                Object.values(PLACEABLE_CATALOG).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7]/80 p-3"
                  >
                    <div>
                      <div className="font-display text-sm font-bold text-amber-950">
                        {entry.name}
                      </div>
                      <p className="text-xs text-amber-900/85">{entry.description}</p>
                    </div>
                    <span className="shrink-0 rounded-xl border border-amber-900/40 bg-[#FDE68A] px-2.5 py-1 text-xs font-extrabold text-amber-950">
                      {entry.cost}G
                    </span>
                  </div>
                ))}

              {indexTab === 'pets' &&
                state.pets.map((pet) => (
                  <div
                    key={pet.id}
                    className="flex items-center justify-between rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7]/80 p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-amber-950">
                          {pet.name}
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                          {pet.bonusLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-amber-900/85">{pet.bio}</p>
                    </div>
                    <Sparkles className="h-5 w-5 shrink-0 text-[#7C3AED]" />
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
