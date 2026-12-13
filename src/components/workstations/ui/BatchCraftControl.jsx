import { Minus, Plus } from 'lucide-react';

/**
 * Pure presentational batch-count stepper shown when a discovered recipe/formula is slotted.
 */
export default function BatchCraftControl({
  value = 1,
  max = 1,
  accent,
  disabled = false,
  onChange,
}) {
  if (max <= 1) return null;

  const safeVal = Math.max(1, Math.min(max, value));

  return (
    <div
      aria-label="Batch craft quantity"
      className="inline-flex items-center gap-1 rounded-full bg-[#FAF6EC] p-1 shadow-[0_6px_16px_-10px_rgb(62_49_38/0.32)]"
    >
      <button
        type="button"
        disabled={disabled || safeVal <= 1}
        onClick={() => onChange?.(Math.max(1, safeVal - 1))}
        aria-label="Decrease batch count"
        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F2EDE0] text-[#3E3126] transition hover:bg-[#E6DFCE] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" strokeWidth={3} />
      </button>

      <span className="min-w-[40px] px-1 text-center font-display text-xs font-bold tabular-nums text-[#3E3126]">
        ×{safeVal}
      </span>

      <button
        type="button"
        disabled={disabled || safeVal >= max}
        onClick={() => onChange?.(Math.min(max, safeVal + 1))}
        aria-label="Increase batch count"
        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F2EDE0] text-[#3E3126] transition hover:bg-[#E6DFCE] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={3} />
      </button>

      <button
        type="button"
        disabled={disabled || safeVal >= max}
        onClick={() => onChange?.(max)}
        title={`Craft maximum (${max})`}
        className="rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
        style={{
          backgroundColor: accent?.chipBg || '#F9E7D2',
          color: accent?.chipText || '#3E3126',
        }}
      >
        Max ({max})
      </button>
    </div>
  );
}
