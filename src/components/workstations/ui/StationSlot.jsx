import { Minus, Plus } from 'lucide-react';
import GameArtIcon from '../../assets/GameArtIcon';

/**
 * Pure presentational orbital ingredient / sigil slot around the workstation vessel.
 */
export default function StationSlot({
  index,
  item,
  label,
  accent,
  justPopped = false,
  disabled = false,
  onRemove,
}) {
  const artType = item?.artType || (item?.id?.startsWith('rune_') ? 'rune' : 'ingredient');

  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={() => item && !disabled && onRemove?.(index)}
        disabled={!item || disabled}
        aria-label={item ? `Remove ${item.name} from ${label}` : `Empty ${label}`}
        title={
          item
            ? `Click to remove ${item.name}`
            : `Pick an item from the drawer to fill ${label}`
        }
        className={`group relative flex h-[72px] w-[72px] items-center justify-center rounded-full transition duration-200 sm:h-[82px] sm:w-[82px] ${
          item
            ? 'bg-[#FAF6EC] hover:-translate-y-0.5 active:scale-95'
            : 'bg-[#FAF6EC]/96'
        } ${justPopped ? 'animate-slot-pop' : ''}`}
        style={
          item
            ? {
                boxShadow: `0 0 0 2.5px ${accent?.secondary || '#F5C754'}, 0 12px 24px -14px ${accent?.shadowTint || 'rgba(62,49,38,0.35)'}`,
              }
            : {
                boxShadow:
                  'inset 0 0 0 2px rgba(140, 125, 107, 0.24), 0 8px 18px -10px rgba(62, 49, 38, 0.34)',
              }
        }
      >
        {item ? (
          <>
            <GameArtIcon type={artType} id={item.id} className="h-11 w-11 sm:h-12 sm:w-12" />
            {!disabled && (
              <span
                aria-hidden
                className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#C86D51] text-[#FAF6EC] ring-2 ring-[#FAF6EC] transition group-hover:scale-110"
              >
                <Minus className="h-3 w-3" strokeWidth={3.5} />
              </span>
            )}
          </>
        ) : (
          <span
            className="flex h-8 w-8 items-center justify-center rounded-full"
            style={{
              backgroundColor: accent?.primarySoft || 'rgba(200, 109, 81, 0.12)',
              color: accent?.primary || '#8C7D6B',
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={2.75} />
          </span>
        )}
      </button>

      <span className="max-w-[96px] truncate rounded-full bg-[#FAF6EC]/95 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#3E3126] shadow-[0_4px_10px_-8px_rgb(62_49_38/0.4)]">
        {item ? item.name : label}
      </span>
    </div>
  );
}
