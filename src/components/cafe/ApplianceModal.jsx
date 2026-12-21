import { useState } from 'react';
import { ArrowUpCircle, CheckCircle2, Clock, Droplets, Plus, Sparkles } from 'lucide-react';
import { PLACEABLE_CATALOG, getApplianceUpgradeCost } from '../../data/seedData';
import { CUSTOMIZATION_THEMES, THEMED_PLACEABLE_ITEMS } from '../../data/cafeCustomizationCatalog';
import { getApplianceAssetUrl } from '../../data/cafeAssetManifest';
import { useGame } from '../../context/useGame';
import {
  APPLIANCE_WORKSTATION,
  getCleanlinessSpeedMultiplier,
  getCleanlinessTone,
  getStationCleanliness,
} from '../../utils/workstationCleanliness';
import GameArtIcon from '../assets/GameArtIcon';
import GameIcon from '../assets/GameIcon';
import CozyModal from '../ui/CozyModal';
import CozyGoldPill from '../ui/CozyGoldPill';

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
    scrubWorkstation,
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
  const goldShortfall = Math.max(0, upgradeCost - state.player.gold);

  const compatibleRecipes = state.recipes.filter(
    (r) => r.unlocked && r.appliance === cell.objectType
  );
  const linkedStation = APPLIANCE_WORKSTATION[cell.objectType] || null;
  const cleanliness = linkedStation
    ? getStationCleanliness(state.workstationCleanliness, linkedStation)
    : 100;
  const cleanlinessTone = getCleanlinessTone(cleanliness);
  const speedPenaltyPct = Math.round((getCleanlinessSpeedMultiplier(cleanliness) - 1) * 100);

  const activeSlot = pickingSlotIdx !== null ? slots[pickingSlotIdx] : null;
  const showRecipePicker = pickingSlotIdx !== null && activeSlot && !activeSlot.recipeId;

  const modalSubtitle = [
    `${slots.length} Cooking Slots`,
    `Tile (${target.row + 1}, ${target.col + 1})`,
    themeName ? `${themeName} theme` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <CozyModal
      open
      onClose={onClose}
      size="md"
      title={themedVariant?.name || catalog?.name}
      subtitle={modalSubtitle}
      icon={
        applianceAssetUrl ? (
          <img
            src={applianceAssetUrl}
            alt=""
            draggable="false"
            className="h-9 w-9 object-contain"
          />
        ) : (
          <GameIcon name={applianceIcon} className="h-6 w-6" />
        )
      }
      headerRight={
        <div className="flex items-center gap-2">
          <span className="cozy-chip bg-honey-soft text-espresso">Lv.{level}</span>
          <CozyGoldPill amount={state.player.gold} />
        </div>
      }
    >
      {/* Capacity & Upgrade Banner */}
      <div className="cozy-well flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="space-y-0.5">
          <div className="text-xs font-extrabold text-espresso">
            Current Capacity: {slots.length} Slots
          </div>
          {bonuses.speedBonusPct > 0 ? (
            <div className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-2 py-0.5 text-[11px] font-extrabold text-sage-deep">
              Cashier Speed Boost: -{bonuses.speedBonusPct}% Cook Time
            </div>
          ) : (
            <div className="text-[11px] font-bold text-taupe">
              {level < 6
                ? 'Upgrade to unlock another concurrent cooking slot'
                : 'Fully upgraded appliance'}
            </div>
          )}
        </div>

        {level < 6 ? (
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              disabled={!canAffordUpgrade}
              title={!canAffordUpgrade ? `Need ${goldShortfall} more gold to upgrade` : undefined}
              onClick={() => upgradeAppliance(target.row, target.col)}
              className={`cozy-pill px-3.5 py-2 text-xs ${
                canAffordUpgrade ? 'cozy-pill-honey' : 'cozy-pill-soft'
              }`}
            >
              <ArrowUpCircle className="h-4 w-4" />
              <span>
                Upgrade to Lv.{level + 1} (+1 Slot) — {upgradeCost} Gold
              </span>
            </button>
            {!canAffordUpgrade && (
              <span className="text-[10px] font-bold text-taupe">
                Need {goldShortfall.toLocaleString()} more gold
              </span>
            )}
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1.5 text-xs font-extrabold text-sage-deep">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Max Level Reached
          </span>
        )}
      </div>

      {/* Integrated Cleanliness Meter */}
      {linkedStation && (
        <div className="cozy-well mt-3 flex flex-wrap items-center justify-between gap-3 p-3">
          <div className="flex items-center gap-2.5">
            <Droplets className="h-4 w-4 shrink-0" style={{ color: cleanlinessTone }} />
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold text-espresso">
                <span>Cleanliness: {cleanliness}%</span>
                {cleanliness <= 0 ? (
                  <span className="rounded-full bg-[#FDE8E8] px-2 py-0.5 text-[10px] font-black text-[#A3453A]">
                    Locked — Scrub to cook
                  </span>
                ) : speedPenaltyPct > 0 ? (
                  <span className="rounded-full bg-[#FDF1DC] px-2 py-0.5 text-[10px] font-black text-[#8F5A1C]">
                    +{speedPenaltyPct}% Cook Time
                  </span>
                ) : (
                  <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[10px] font-extrabold text-sage-deep">
                    Sparkling
                  </span>
                )}
              </div>
              <div className="mt-1 h-2 w-40 overflow-hidden rounded-full bg-[#E8DFCE]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${cleanliness}%`, backgroundColor: cleanlinessTone }}
                />
              </div>
            </div>
          </div>
          {cleanliness < 100 && (
            <button
              type="button"
              onClick={() => scrubWorkstation(linkedStation)}
              className="cozy-pill cozy-pill-soft px-3.5 py-1.5 text-xs font-extrabold text-sage-deep"
            >
              <Droplets className="h-3.5 w-3.5" />
              <span>Scrub (+25%)</span>
            </button>
          )}
        </div>
      )}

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
                aria-pressed={selected}
                onClick={() => setPickingSlotIdx(selected ? null : idx)}
                className={`flex min-h-[124px] flex-col items-center justify-center gap-1.5 rounded-[22px] p-3.5 text-center transition ${
                  selected
                    ? 'cozy-ring bg-cream-light'
                    : 'bg-slot/90 shadow-[inset_0_0_0_2px_var(--color-slot-ring)] hover:bg-cream-deep'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full transition ${
                    selected ? 'bg-honey text-espresso' : 'bg-cream-light text-ink-soft'
                  }`}
                >
                  <Plus className="h-4 w-4" strokeWidth={2.5} />
                </div>
                <span className="font-display text-xs font-bold text-espresso">
                  Slot {idx + 1} Empty
                </span>
                <span className="text-[11px] font-bold text-amber-ink">
                  {selected ? 'Choosing Recipe…' : 'Tap to Cook'}
                </span>
              </button>
            );
          }

          return (
            <div
              key={idx}
              className={`flex min-h-[124px] flex-col justify-between rounded-[22px] bg-cream-light p-3.5 transition ${
                isDone ? 'cozy-ring' : ''
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slot/70">
                  {recipe && <GameArtIcon type="recipe" id={recipe.id} className="h-7 w-7" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-xs font-bold text-espresso">
                    {recipe?.name}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-taupe">Slot {idx + 1}</span>
                    {isDone && (
                      <span className="rounded-full bg-sage-soft px-1.5 py-0.5 text-[10px] font-extrabold text-sage-deep">
                        Ready
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {isDone ? (
                <button
                  type="button"
                  onClick={() => collectApplianceBatch(target, idx)}
                  className="cozy-pill cozy-pill-honey mt-3 w-full py-2 text-xs"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Collect Batch</span>
                </button>
              ) : (
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs font-extrabold tabular-nums text-amber-ink">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatRemaining(remainingMs)}
                    </span>
                    <span className="text-taupe">{pct}%</span>
                  </div>
                  <div className="cozy-track mt-1.5">
                    <span style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Compatible Unlocked Recipe Picker */}
      {showRecipePicker && (
        <div className="cozy-well mt-4 animate-rise-in p-3.5">
          <div className="cozy-ruled flex items-center justify-between pb-2.5">
            <h3 className="font-display text-sm font-bold text-espresso">
              Choose Recipe for Slot {pickingSlotIdx + 1}
            </h3>
            <button
              type="button"
              onClick={() => setPickingSlotIdx(null)}
              className="cozy-pill cozy-pill-soft px-3 py-1.5 text-xs"
            >
              Cancel
            </button>
          </div>

          {compatibleRecipes.length === 0 ? (
            <p className="py-6 text-center text-xs font-bold text-taupe">
              No discovered recipes for this station yet. Experiment in Bake, Cook, or Cauldron to discover new recipes!
            </p>
          ) : (
            <div className="cozy-scroll mt-3 max-h-[220px] space-y-2.5 overflow-y-auto pr-1">
              {compatibleRecipes.map((recipe) => {
                const ingEntries = Object.entries(recipe.ingredients);
                const hasAllIngredients = ingEntries.every(([ingId, qty]) => {
                  const found = state.inventory.ingredients.find((i) => i.id === ingId);
                  return found && found.qty >= qty;
                });

                return (
                  <div
                    key={recipe.id}
                    className="flex flex-col justify-between gap-2.5 rounded-[20px] bg-card p-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream-light text-2xl">
                        <GameArtIcon type="recipe" id={recipe.id} className="h-8 w-8" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-espresso">
                          {recipe.name}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {ingEntries.map(([ingId, qty]) => {
                            const invItem = state.inventory.ingredients.find(
                              (i) => i.id === ingId
                            );
                            const ok = (invItem?.qty ?? 0) >= qty;
                            return (
                              <span
                                key={ingId}
                                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                  ok
                                    ? 'bg-sage-soft text-sage-deep'
                                    : 'bg-coral-soft text-coral'
                                }`}
                              >
                                <GameArtIcon type="ingredient" id={ingId} className="inline h-4 w-4" /> {invItem?.name} {invItem?.qty ?? 0}/{qty}
                              </span>
                            );
                          })}
                        </div>
                        <div className="mt-1 text-[11px] font-bold text-taupe">
                          Yield: ×{recipe.batchYield} · Sell:{' '}
                          <span className="text-amber-ink">{recipe.unitPrice}g ea</span> ·{' '}
                          {recipe.xpPerUnit} XP / {recipe.repPerUnit} Rep per unit
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <button
                        type="button"
                        disabled={!hasAllIngredients}
                        title={!hasAllIngredients ? 'Missing required ingredients' : undefined}
                        onClick={() => {
                          startApplianceJob(target.row, target.col, pickingSlotIdx, recipe.id);
                          setPickingSlotIdx(null);
                        }}
                        className={`cozy-pill px-3.5 py-2 text-xs ${
                          hasAllIngredients ? 'cozy-pill-dark' : 'cozy-pill-soft'
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Cook ({recipe.durationSec}s)</span>
                      </button>
                      {!hasAllIngredients && (
                        <span className="text-[10px] font-bold text-coral">
                          Missing ingredients
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </CozyModal>
  );
}
