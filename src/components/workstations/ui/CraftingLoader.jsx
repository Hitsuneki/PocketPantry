import { Sparkles } from 'lucide-react';

/**
 * Pure presentational animated crafting progress card.
 * Displays rotating cozy messages and a smooth station-accent progress bar.
 */
export default function CraftingLoader({
  title = 'Crafting...',
  message = 'Cooking up ideas...',
  progress = 0,
  accent,
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full max-w-[340px] animate-pop-in rounded-3xl bg-[#FAF6EC] px-5 py-4 shadow-[0_14px_30px_-16px_rgb(62_49_38/0.35)]"
      style={{
        boxShadow: `0 0 0 2px ${accent?.secondarySoft || 'rgba(245, 199, 84, 0.35)'}, 0 14px 30px -16px ${accent?.shadowTint || 'rgba(62,49,38,0.35)'}`,
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="animate-sparkle flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
            style={{
              backgroundColor: accent?.primarySoft || 'rgba(200, 109, 81, 0.14)',
              color: accent?.primary || '#C86D51',
            }}
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0 text-left">
            <p className="truncate font-display text-sm font-bold leading-tight text-[#3E3126]">
              {title}
            </p>
            <p
              key={message}
              className="animate-fade-in truncate text-xs font-bold text-[#8C7D6B]"
            >
              {message}
            </p>
          </div>
        </div>

        <span
          className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black tabular-nums"
          style={{
            backgroundColor: accent?.chipBg || '#F9E7D2',
            color: accent?.chipText || '#3E3126',
          }}
        >
          {clamped}%
        </span>
      </div>

      {/* Smooth Progress Track */}
      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EFEAD9]">
        <div
          className="h-full rounded-full transition-[width] duration-100 ease-out"
          style={{
            width: `${clamped}%`,
            background: accent?.progressGradient || 'linear-gradient(90deg, #C86D51, #F5C754)',
          }}
        />
      </div>
    </div>
  );
}
