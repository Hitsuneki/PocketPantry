import { useState } from 'react';
import { ArrowUpCircle, Clock, Plus, Sparkles, X } from 'lucide-react';
import { PLACEABLE_CATALOG, getApplianceUpgradeCost } from '../../data/seedData';
import { CUSTOMIZATION_THEMES, THEMED_PLACEABLE_ITEMS } from '../../data/cafeCustomizationCatalog';
import { getApplianceAssetUrl } from '../../data/cafeAssetManifest';
import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';

function formatRemaining(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function ApplianceModal({ target, onClose }) {
  const {
    state,
    now,
    bonuses,
    upgradeAppliance,
    startApplianceJob,
    collectApplianceBatch,
  } = useGame();

  const [pickingSlotIdx, setPickingSlotIdx] = useState(null);

  if (!target) return null;
  const cell = state.grid?.[target.row]?.[target.col];
  if (!cell || !cell.applianceState) return null;

  const catalog = PLACEABLE_CATALOG[cell.objectType];
  const themedVariant = THEMED_PLACEABLE_ITEMS.find(
    (item) => item.variant_id === cell.variant_id
  );
  const themeName = CUSTOMIZATION_THEMES.find(
    (theme) => theme.id === cell.theme_id
  )?.name;
  const applianceAssetUrl = getApplianceAssetUrl(
    cell.objectType,
    cell.theme_id || 'cozy_cartoon',
    cell.facing,
    cell.variant_id
  );
  const applianceIcon =
    cell.objectType === 'oven'
      ? 'oven'
      : cell.objectType === 'stove'
        ? 'cook'
        : cell.objectType === 'coffee_machine'
          ? 'coffee-brewer'
          : 'appliance';
  const { level, slots } = cell.applianceState;
  const upgradeCost = getApplianceUpgradeCost(level);
  const canAffordUpgrade = state.player.gold >= upgradeCost && level < 6;

  const compatibleRecipes = state.recipes.filter(
    (r) => r.unlocked && r.appliance === cell.objectType
  );

  const activeSlot = pickingSlotIdx !== null ? slots[pickingSlotIdx] : null;
  const showRecipePicker = pickingSlotIdx !== null && activeSlot && !activeSlot.recipeId;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-amber-950/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FFFBEB] p-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b-2 border-amber-900/15 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-amber-900 bg-[#FEF3C7] shadow-sm">
              {applianceAssetUrl ? (
                <img
                  src={applianceAssetUrl}
                  alt=""
                  draggable="false"
                  className="h-full w-full object-contain"
                />
              ) : (
                <GameIcon name={applianceIcon} className="h-6 w-6" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold text-amber-950">
                  {themedVariant?.name || catalog?.name}
                </h2>
                <span className="rounded-full border border-amber-900 bg-[#FDE68A] px-2 py-0.5 text-xs font-extrabold text-amber-950">
                  Lv.{level}
                </span>
              </div>
              <p className="text-xs font-semibold text-amber-800">
                {slots.length} Cooking Slots • Tile ({target.row + 1}, {target.col + 1})
              </p>
              {themeName && (
                <p className="text-[10px] font-bold text-emerald-800">{themeName} theme asset</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border-2 border-amber-900 bg-[#FEF3C7] p-1.5 text-amber-900 hover:bg-[#FDE68A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Gold Upgrade Banner */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-900/40 bg-[#FEF3C7] p-3">
          <div className="text-xs font-bold text-amber-950">
            <div>Current Capacity: {slots.length} Slots</div>
            {bonuses.speedBonusPct > 0 && (
              <div className="text-[11px] text-emerald-700">
                Cashier Speed Boost: -{bonuses.speedBonusPct}% Cook Time
              </div>
            )}
          </div>

          {level < 6 ? (
            <button
              type="button"
              disabled={!canAffordUpgrade}
              onClick={() => upgradeAppliance(target.row, target.col)}
              className={`flex items-center gap-1.5 rounded-2xl border-2 border-amber-900 px-3.5 py-2 text-xs font-extrabold transition ${
                canAffordUpgrade
                  ? 'cursor-pointer border-b-4 bg-[#F59E0B] text-amber-950 hover:bg-amber-400'
                  : 'cursor-not-allowed bg-[#FFFBEB] text-amber-800/50'
              }`}
            >
              <ArrowUpCircle className="h-4 w-4" />
              <span>
                Upgrade to Lv.{level + 1} (+1 Slot) — {upgradeCost} Gold
              </span>
            </button>
          ) : (
            <span className="rounded-xl border border-emerald-700/40 bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
              Max Level Reached
            </span>
          )}
        </div>

        {/* Cooking Slots Grid */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {slots.map((slot, idx) => {
            const recipe = slot.recipeId
              ? state.recipes.find((r) => r.id === slot.recipeId)
              : null;
            const remainingMs = slot.completesAt ? Math.max(0, slot.completesAt - now) : 0;
            const isDone = Boolean(slot.recipeId && remainingMs === 0);
            const totalMs =
              slot.startedAt && slot.completesAt ? slot.completesAt - slot.startedAt : 1;
            const pct = slot.recipeId
              ? Math.min(100, Math.round(((totalMs - remainingMs) / totalMs) * 100))
              : 0;

            if (!slot.recipeId) {
              const selected = pickingSlotIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPickingSlotIdx(selected ? null : idx)}
                  className={`flex min-h-[118px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed p-3 text-center transition ${
                    selected
                      ? 'border-amber-900 bg-[#FDE68A]'
                      : 'border-amber-900/45 bg-[#FEF3C7]/60 hover:bg-[#FEF3C7]'
                  }`}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-amber-900 bg-[#FFFBEB] text-amber-900">
                    <Plus className="h-4 w-4" />
                  </div>
                  <span className="font-display text-xs font-bold text-amber-950">
                    Slot {idx + 1} Empty
                  </span>
                  <span className="text-[11px] font-bold text-[#EA580C]">Tap to Cook</span>
                </button>
              );
            }

            return (
              <div
                key={idx}
                className={`flex min-h-[118px] flex-col justify-between rounded-2xl border-2 p-3 ${
                  isDone
                    ? 'border-emerald-800 bg-emerald-50 shadow-md'
                    : 'border-amber-900 bg-[#FEF3C7]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{recipe?.emoji}</span>
                  <div className="min-w-0">
                    <div className="truncate font-display text-xs font-bold text-amber-950">
                      {recipe?.name}
                    </div>
                    <div className="text-[10px] font-bold text-amber-800">Slot {idx + 1}</div>
                  </div>
                </div>

                {isDone ? (
                  <button
                    type="button"
                    onClick={() => collectApplianceBatch(target, idx)}
                    className="mt-2 w-full animate-bounce cursor-pointer rounded-xl border-2 border-b-4 border-amber-950 bg-[#10B981] px-2 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-600"
                  >
                    Collect Batch
                  </button>
                ) : (
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-xs font-extrabold text-[#EA580C]">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatRemaining(remainingMs)}
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full border border-amber-900/40 bg-[#FFFBEB]">
                      <div
                        className="h-full rounded-full bg-[#EA580C] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Compatible Unlocked Recipe Picker */}
        {showRecipePicker && (
          <div className="mt-4 rounded-2xl border-2 border-amber-900 bg-[#FEF3C7] p-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-amber-950">
                Choose Recipe for Slot {pickingSlotIdx + 1}
              </h3>
              <button
                type="button"
                onClick={() => setPickingSlotIdx(null)}
                className="cursor-pointer text-xs font-extrabold text-amber-800 hover:underline"
              >
                Cancel
              </button>
            </div>

            <div className="cozy-scroll mt-2.5 max-h-[200px] space-y-2 overflow-y-auto pr-1">
              {compatibleRecipes.map((recipe) => {
                const ingEntries = Object.entries(recipe.ingredients);
                const hasAllIngredients = ingEntries.every(([ingId, qty]) => {
                  const found = state.inventory.ingredients.find((i) => i.id === ingId);
                  return found && found.qty >= qty;
                });

                return (
                  <div
                    key={recipe.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border-2 border-amber-900/35 bg-[#FFFBEB] p-2.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="text-2xl">{recipe.emoji}</span>
                      <div>
                        <div className="font-display text-sm font-bold text-amber-950">
                          {recipe.name}
                        </div>
                        <div className="mt-0.5 flex flex-wrap gap-1.5">
                          {ingEntries.map(([ingId, qty]) => {
                            const invItem = state.inventory.ingredients.find((i) => i.id === ingId);
                            const ok = (invItem?.qty ?? 0) >= qty;
                            return (
                              <span
                                key={ingId}
                                className={`rounded-lg border px-1.5 py-0.5 text-[10px] font-extrabold ${
                                  ok
                                    ? 'border-emerald-700/30 bg-emerald-50 text-emerald-800'
                                    : 'border-rose-700/30 bg-rose-50 text-rose-700'
                                }`}
                              >
                                {invItem?.icon} {invItem?.name} {invItem?.qty ?? 0}/{qty}
                              </span>
                            );
                          })}
                        </div>
                        <div className="mt-1 text-[10px] font-extrabold text-[#4A3525]">
                          Yield: ×{recipe.batchYield} • Sell: {recipe.unitPrice}g ea
                          {' • '}{recipe.xpPerUnit} XP / {recipe.repPerUnit} Rep per unit
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!hasAllIngredients}
                      onClick={() => {
                        startApplianceJob(target.row, target.col, pickingSlotIdx, recipe.id);
                        setPickingSlotIdx(null);
                      }}
                      className={`shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                        hasAllIngredients
                          ? 'cursor-pointer border-b-4 border-amber-900 bg-[#EA580C] text-white hover:bg-orange-600'
                          : 'cursor-not-allowed border-amber-900/20 bg-amber-100 text-amber-800/50'
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5" />
                        Cook ({recipe.durationSec}s)
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
