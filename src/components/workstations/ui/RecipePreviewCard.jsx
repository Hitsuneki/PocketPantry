import { Sparkles } from 'lucide-react';
import GameArtIcon from '../../assets/GameArtIcon';

/**
 * Pure presentational live recipe / rune preview pill-card.
 * Displays either a known matched outcome or a cozy mystery teaser.
 */
export default function RecipePreviewCard({ preview, accent }) {
  if (!preview) {
    return <div className="h-[52px]" aria-hidden />;
  }

  if (preview.known) {
    return (
      <div
        className="inline-flex max-w-[92vw] animate-pop-in items-center gap-2.5 rounded-2xl bg-[#FAF6EC] py-1.5 pl-2 pr-3.5 shadow-[0_10px_24px_-14px_rgb(62_49_38/0.35)]"
        style={{
          boxShadow: `0 0 0 2px ${accent?.secondary || '#F5C754'}, 0 10px 24px -14px rgb(62 49 38 / 0.32)`,
        }}
      >
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: accent?.secondarySoft || 'rgba(245, 199, 84, 0.25)' }}
        >
          <GameArtIcon type={preview.artType} id={preview.artId} className="h-7 w-7" />
        </span>

        <div className="min-w-0 text-left">
          <p className="truncate font-display text-sm font-bold leading-tight text-[#3E3126]">
            {preview.name}
          </p>
          {preview.subtitle && (
            <p className="truncate text-[10px] font-bold text-[#8C7D6B]">{preview.subtitle}</p>
          )}
        </div>

        <span
          className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black tracking-wide"
          style={{
            backgroundColor: accent?.chipBg || '#F9E7D2',
            color: accent?.chipText || '#3E3126',
          }}
        >
          {preview.caption}
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex max-w-[92vw] animate-fade-in items-center gap-2.5 rounded-2xl bg-[#FAF6EC]/95 px-3.5 py-2 shadow-[0_8px_20px_-14px_rgb(62_49_38/0.28)]">
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
        style={{
          backgroundColor: accent?.primarySoft || 'rgba(200, 109, 81, 0.14)',
          color: accent?.primary || '#C86D51',
        }}
      >
        <Sparkles className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 text-left">
        <p className="truncate font-display text-xs font-bold leading-tight text-[#3E3126]">
          {preview.name}
        </p>
        {preview.subtitle && (
          <p className="truncate text-[10px] font-bold text-[#8C7D6B]">{preview.subtitle}</p>
        )}
      </div>
      {preview.caption && (
        <span className="shrink-0 rounded-full bg-[#F2EDE0] px-2.5 py-0.5 text-[10px] font-extrabold text-[#8C7D6B]">
          {preview.caption}
        </span>
      )}
    </div>
  );
}
