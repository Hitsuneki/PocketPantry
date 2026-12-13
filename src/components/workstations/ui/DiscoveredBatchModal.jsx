import { useState } from 'react';
import { Layers, Minus, Play, Plus, Sparkles } from 'lucide-react';
import GameArtIcon from '../../assets/GameArtIcon';
import CozyModal from '../../ui/CozyModal';

/**
 * Pure presentational modal for batch-crafting already-discovered recipes/formulas
 * belonging to the active workstation.
 */
export default function DiscoveredBatchModal({
  open = false,
  onClose,
  stationTitle = 'Workstation',
  actionLabel = 'Craft',
  accent,
  formulas = [],
  onLoadFormula,
  onBatchCraft,
}) {
  const [counts, setCounts] = useState({});

  const getCount = (formula) => {
    const raw = counts[formula.id] ?? 1;
    const cap = Math.max(1, formula.maxBatches);
    return Math.max(1, Math.min(cap, raw));
  };

  const setCount = (formulaId, nextVal) => {
    setCounts((prev) => ({ ...prev, [formulaId]: nextVal }));
  };

  return (
    <CozyModal
      open={open}
      onClose={onClose}
      size="lg"
      pattern
      title={`Batch ${actionLabel} · Discovered`}
      subtitle={`Craft multiple batches of items you've already discovered in ${stationTitle}`}
      icon={
        <span
          className="flex h-full w-full items-center justify-center rounded-full"
          style={{
            backgroundColor: accent?.primarySoft || 'rgba(200, 109, 81, 0.14)',
            color: accent?.primary || '#C86D51',
          }}
        >
          <Layers className="h-5 w-5" />
        </span>
      }
    >
      {formulas.length === 0 ? (
        <div className="rounded-3xl bg-[#FAF6EC] px-6 py-10 text-center shadow-[0_8px_20px_-14px_rgb(62_49_38/0.25)]">
          <Sparkles
            className="mx-auto h-7 w-7"
            style={{ color: accent?.primary || '#C86D51' }}
          />
          <p className="mt-2 font-display text-base font-bold text-[#3E3126]">
            No discoveries here yet
          </p>
          <p className="mt-1 text-xs font-bold text-[#8C7D6B]">
            Experiment in the slots first — once an item is discovered, you can batch craft it here anytime!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
          {formulas.map((formula) => {
            const canMake = formula.maxBatches > 0;
            const qty = getCount(formula);
            const totalYield = qty * (formula.yieldPerBatch || 1);

            return (
              <article
                key={formula.id}
                className={`flex flex-col justify-between rounded-2xl bg-[#FAF6EC] p-3.5 shadow-[0_8px_20px_-14px_rgb(62_49_38/0.26)] transition ${
                  canMake ? '' : 'opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: accent?.primarySoft || 'rgba(242,237,224,0.9)' }}
                    >
                      <GameArtIcon
                        type={formula.artType}
                        id={formula.artId}
                        className="h-9 w-9"
                      />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold text-[#3E3126]">
                        {formula.name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        {formula.subtitle && (
                          <span className="text-[10px] font-bold text-[#8C7D6B]">
                            {formula.subtitle}
                          </span>
                        )}
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-black"
                          style={{
                            backgroundColor: canMake
                              ? accent?.chipBg || '#E4EEDB'
                              : '#E6DFCE',
                            color: canMake ? accent?.chipText || '#3E3126' : '#8C7D6B',
                          }}
                        >
                          {canMake ? `Can make ×${formula.maxBatches}` : 'Low ingredients'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Ingredient requirement chips */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {formula.inputDetails.map((ing) => {
                      const needTotal = ing.needed * qty;
                      const enough = ing.owned >= needTotal;
                      return (
                        <span
                          key={ing.id}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            enough
                              ? 'bg-[#F2EDE0] text-[#3E3126]'
                              : 'bg-[#F8D5C8] text-[#9E3C24]'
                          }`}
                        >
                          <GameArtIcon
                            type={ing.id.startsWith('rune_') ? 'rune' : 'ingredient'}
                            id={ing.id}
                            className="h-3.5 w-3.5"
                          />
                          <span className="max-w-[92px] truncate">{ing.name}</span>
                          <span className="tabular-nums opacity-80">
                            {ing.owned}/{needTotal}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Controls Footer */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dotted border-dotted-line pt-2.5">
                  <div className="inline-flex items-center gap-1 rounded-full bg-[#F2EDE0] p-0.5">
                    <button
                      type="button"
                      disabled={!canMake || qty <= 1}
                      onClick={() => setCount(formula.id, Math.max(1, qty - 1))}
                      aria-label={`Decrease ${formula.name} batch`}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF6EC] text-[#3E3126] transition hover:bg-[#E6DFCE] disabled:opacity-40"
                    >
                      <Minus className="h-3 w-3" strokeWidth={3} />
                    </button>
                    <span className="min-w-[32px] text-center font-display text-xs font-bold tabular-nums text-[#3E3126]">
                      ×{qty}
                    </span>
                    <button
                      type="button"
                      disabled={!canMake || qty >= formula.maxBatches}
                      onClick={() => setCount(formula.id, Math.min(formula.maxBatches, qty + 1))}
                      aria-label={`Increase ${formula.name} batch`}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF6EC] text-[#3E3126] transition hover:bg-[#E6DFCE] disabled:opacity-40"
                    >
                      <Plus className="h-3 w-3" strokeWidth={3} />
                    </button>
                    {formula.maxBatches > 1 && (
                      <button
                        type="button"
                        disabled={!canMake || qty >= formula.maxBatches}
                        onClick={() => setCount(formula.id, formula.maxBatches)}
                        className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase text-[#8C7D6B] hover:text-[#3E3126] disabled:opacity-40"
                      >
                        Max
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!canMake}
                      onClick={() => {
                        onLoadFormula?.(formula, qty);
                        onClose?.();
                      }}
                      className="rounded-full bg-[#F2EDE0] px-3 py-1.5 text-[11px] font-extrabold text-[#3E3126] transition hover:bg-[#E6DFCE] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Slot
                    </button>

                    <button
                      type="button"
                      disabled={!canMake}
                      onClick={() => {
                        onBatchCraft?.(formula.inputs, qty);
                        onClose?.();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-xs font-bold transition hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                      style={
                        canMake
                          ? {
                              backgroundColor: accent?.buttonBg || '#3E3126',
                              color: accent?.buttonText || '#FAF6EC',
                            }
                          : { backgroundColor: '#E6DFCE', color: '#8C7D6B' }
                      }
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>
                        {actionLabel} (+{totalYield})
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </CozyModal>
  );
}
