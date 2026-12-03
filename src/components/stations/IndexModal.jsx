import { useState } from 'react';
import { Lock, Sparkles, Unlock, X } from 'lucide-react';
import { APOTHECARY_FORMULAS } from '../../data/apothecary';
import { PLACEABLE_CATALOG } from '../../data/seedData';
import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';

const TABS = [
  { id: 'recipes', label: 'Café Recipes', icon: 'recipes' },
  { id: 'runes', label: 'Runes & Synthesis', icon: 'runes' },
  { id: 'catalog', label: 'Café Catalog', icon: 'appliance' },
  { id: 'pets', label: 'Critter Pets', icon: 'pet' },
];

const APPLIANCE_NAMES = {
  oven: 'Oven',
  coffee_machine: 'Coffee Machine',
  microwave: 'Microwave',
};

export default function IndexModal({ open, onClose }) {
  const { state } = useGame();
  const [activeTab, setActiveTab] = useState('recipes');
  if (!open) return null;

  const unlockedRecipes = state.recipes.filter((recipe) => recipe.unlocked).length;
  const runeOutputs = APOTHECARY_FORMULAS.filter((formula) => formula.output.type === 'rune');
  const knownRuneIds = new Set(state.inventory.runes.map((rune) => rune.id));
  const totalRuneCount = new Set([
    ...state.inventory.runes.map((rune) => rune.id),
    ...runeOutputs.map((formula) => formula.output.id),
  ]).size;
  const getItemName = (id) =>
    [...state.inventory.ingredients, ...state.inventory.seeds, ...state.inventory.runes]
      .find((item) => item.id === id)?.name ||
    APOTHECARY_FORMULAS.find((formula) => formula.output.id === id)?.output.name ||
    id.replaceAll('_', ' ');

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-amber-950/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-3xl rounded-3xl border-2 border-b-4 border-amber-950 bg-[#FFFBEB] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b-2 border-violet-900/15 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-amber-950 bg-[#7C3AED] text-white">
              <GameIcon name="recipes" className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-amber-950">Almanac & Recipe Index</h2>
              <p className="text-xs font-semibold text-violet-800">
                {unlockedRecipes}/{state.recipes.length} Café recipes discovered
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Index"
            className="cursor-pointer rounded-xl border-2 border-amber-900 bg-[#FEF3C7] p-1.5 text-amber-900 hover:bg-[#FDE68A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-violet-900/20 bg-violet-100/70 p-1 sm:grid-cols-4">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer rounded-xl px-2 py-1.5 text-xs font-extrabold transition ${
                activeTab === tab.id
                  ? 'border-2 border-amber-950 bg-[#7C3AED] text-white shadow-sm'
                  : 'text-violet-950 hover:bg-white/60'
              }`}
            >
              <GameIcon name={tab.icon} className="mr-1 inline h-3.5 w-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="cozy-scroll mt-4 max-h-[min(60vh,480px)] space-y-2.5 overflow-y-auto pr-1">
          {activeTab === 'recipes' && state.recipes.map((recipe) => {
            const ingredients = recipe.ingredientIds || Object.keys(recipe.ingredients);
            return (
              <article
                key={recipe.id}
                className={`flex items-start gap-3 rounded-2xl border-2 p-3 ${
                  recipe.unlocked ? 'border-amber-900/40 bg-[#FEF3C7]/80' : 'border-violet-900/30 bg-violet-50/70'
                }`}
              >
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-900/30 ${
                  recipe.unlocked ? 'bg-[#FFFBEB] text-2xl' : 'bg-violet-200 text-xl text-violet-700'
                }`}>
                  {recipe.unlocked ? recipe.emoji : '✦'}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-amber-950">
                      {recipe.unlocked ? recipe.name : '???'}
                    </h3>
                    <span className="rounded-md bg-amber-900/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                      {recipe.unlocked ? APPLIANCE_NAMES[recipe.appliance] || recipe.appliance : 'Undiscovered'}
                    </span>
                  </div>
                  {recipe.unlocked ? (
                    <>
                      <p className="mt-1 text-xs text-amber-900/80">
                        Ingredients: {ingredients.map(getItemName).join(' + ')}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-xs text-violet-800">Experiment with ingredients in Cook Mode to discover this dish.</p>
                  )}
                  <p className="mt-1 text-xs font-bold text-amber-900/80">
                    Yield: ×{recipe.batchYield} • Sell: {recipe.unitPrice}g ea • {recipe.xpPerUnit} XP / {recipe.repPerUnit} Rep per unit
                  </p>
                </div>
                {recipe.unlocked
                  ? <Unlock className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />
                  : <Lock className="mt-1 h-4 w-4 shrink-0 text-violet-600" />}
              </article>
            );
          })}

          {activeTab === 'runes' && (
            <>
              <div className="rounded-xl border border-violet-900/20 bg-violet-100 px-3 py-2 text-xs font-extrabold text-violet-950">
                {knownRuneIds.size}/{totalRuneCount} Runes discovered • {state.discoveredCombinations.length} synthesis records
              </div>
              {state.inventory.runes.map((rune) => (
                <article key={rune.id} className="flex items-start gap-3 rounded-2xl border-2 border-violet-900/30 bg-violet-50 p-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-900/20 bg-white text-2xl">{rune.icon}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm font-bold text-violet-950">{rune.name} <span className="text-xs">x{rune.qty}</span></h3>
                    <p className="mt-0.5 text-xs text-violet-900">{rune.lore || rune.note}</p>
                    <p className="mt-1 text-xs font-semibold text-violet-800">{rune.passive || 'A base woodland rune used in Apothecary formulas.'}</p>
                  </div>
                  <Sparkles className="h-4 w-4 shrink-0 text-violet-600" />
                </article>
              ))}
              <h3 className="pt-2 font-display font-bold text-amber-950">Synthesis Log</h3>
              {state.discoveredCombinations.length === 0 ? (
                <p className="rounded-xl bg-[#FEF3C7] p-3 text-xs font-semibold text-amber-800">Your successful formulas will be recorded here.</p>
              ) : state.discoveredCombinations.map((record) => (
                <article key={record.id} className="rounded-2xl border-2 border-amber-900/30 bg-[#FEF3C7]/80 p-3">
                  <div className="font-display text-sm font-bold text-amber-950">{record.output.name}</div>
                  <p className="mt-1 text-xs font-semibold text-amber-900">
                    {record.inputs.map(getItemName).join(' + ')}
                  </p>
                </article>
              ))}
              <h3 className="pt-2 font-display font-bold text-amber-950">Unknown Rune Formulas</h3>
              {runeOutputs.filter((formula) => !knownRuneIds.has(formula.output.id)).map((formula) => (
                <div key={formula.id} className="flex items-center gap-2 rounded-xl border border-violet-900/20 bg-violet-50/60 p-2 text-xs font-bold text-violet-800">
                  <Lock className="h-3.5 w-3.5" /> ??? — {formula.inputs.length} materials
                </div>
              ))}
            </>
          )}

          {activeTab === 'catalog' && Object.values(PLACEABLE_CATALOG).map((entry) => (
            <article key={entry.id} className="flex items-center justify-between rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7]/80 p-3">
              <div>
                <h3 className="font-display text-sm font-bold text-amber-950">{entry.name}</h3>
                <p className="text-xs text-amber-900/85">{entry.description}</p>
              </div>
              <span className="shrink-0 rounded-xl border border-amber-900/40 bg-[#FDE68A] px-2.5 py-1 text-xs font-extrabold text-amber-950">{entry.cost}G</span>
            </article>
          ))}

          {activeTab === 'pets' && state.pets.map((pet) => (
            <article key={pet.id} className="flex items-center justify-between rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7]/80 p-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-sm font-bold text-amber-950">{pet.name}</h3>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">{pet.bonusLabel}</span>
                </div>
                <p className="mt-0.5 text-xs text-amber-900/85">{pet.bio}</p>
              </div>
              <Sparkles className="h-5 w-5 shrink-0 text-[#7C3AED]" />
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
