import GameArtIcon from '../../assets/GameArtIcon';

/**
 * Pure presentational ingredient / reagent card for the workstation pantry shelf.
 * Accepts only clean props & callbacks for effortless design swaps.
 */
export default function IngredientCard({
  item,
  remaining = 0,
  selectedCount = 0,
  disabled = false,
  accent,
  tutorialId,
  onSelect,
  onHoverStart,
  onHoverEnd,
  compact = false,
}) {
  const artType = item.artType || (item.id.startsWith('rune_') ? 'rune' : 'ingredient');
  const isSelected = selectedCount > 0;

  if (compact) {
    return (
      <button
        type="button"
        data-tutorial={tutorialId}
        disabled={disabled}
        onClick={() => onSelect?.(item.id)}
        aria-label={`Add ${item.name} (${remaining} remaining)`}
        className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FAF6EC] shadow-[0_6px_14px_-10px_rgb(62_49_38/0.35)] transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45`}
        style={isSelected ? { boxShadow: `0 0 0 2px ${accent?.ring || '#F5C754'}` } : undefined}
      >
        <GameArtIcon type={artType} id={item.id} className="h-8 w-8" />
        <span className="pointer-events-none absolute -right-1 -top-1 min-w-[18px] rounded-full bg-[#3E3126] px-1 py-0.5 text-center text-[9px] font-black leading-none text-[#FAF6EC]">
          {remaining}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      data-tutorial={tutorialId}
      disabled={disabled}
      onClick={() => onSelect?.(item.id)}
      onMouseEnter={() => onHoverStart?.(item)}
      onMouseLeave={() => onHoverEnd?.(item)}
      aria-label={`Add ${item.name} (${remaining} remaining)`}
      className={`group relative flex flex-col items-center justify-between gap-1 rounded-2xl bg-[#FAF6EC] px-2 pb-2 pt-2.5 text-center shadow-[0_6px_16px_-12px_rgb(62_49_38/0.32)] transition duration-150 ${
        disabled
          ? 'cursor-not-allowed opacity-45'
          : 'hover:-translate-y-0.5 hover:bg-[#FFFDF7] hover:shadow-[0_10px_20px_-12px_rgb(62_49_38/0.38)] active:scale-[0.97]'
      }`}
      style={
        isSelected
          ? {
              boxShadow: `0 0 0 2px ${accent?.ring || '#F5C754'}, 0 8px 18px -12px ${accent?.shadowTint || 'rgba(62,49,38,0.3)'}`,
              backgroundColor: '#FFFDF7',
            }
          : undefined
      }
    >
      {/* Quantity pill */}
      <span className="pointer-events-none absolute right-1.5 top-1.5 min-w-[20px] rounded-full bg-[#3E3126]/90 px-1.5 py-0.5 text-center text-[10px] font-black leading-none tabular-nums text-[#FAF6EC]">
        {remaining}
      </span>

      {/* Slotted count indicator */}
      {isSelected && (
        <span
          className="pointer-events-none absolute left-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-black leading-none"
          style={{
            backgroundColor: accent?.secondary || '#F5C754',
            color: '#3E3126',
          }}
        >
          +{selectedCount}
        </span>
      )}

      <span
        className="flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-150 group-hover:scale-105"
        style={{ backgroundColor: accent?.primarySoft || 'rgba(242, 237, 224, 0.9)' }}
      >
        <GameArtIcon type={artType} id={item.id} className="h-8 w-8" />
      </span>

      <span className="w-full truncate text-[11px] font-extrabold leading-tight text-[#3E3126]">
        {item.name}
      </span>
    </button>
  );
}
