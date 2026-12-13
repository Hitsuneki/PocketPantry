/**
 * Pure presentational workstation CTA / utility button.
 * Styled with warm oat/ivory surfaces, soft warm elevation, and per-station accents.
 */
export default function StationButton({
  label,
  icon,
  variant = 'primary', // 'primary' | 'secondary'
  accent,
  disabled = false,
  loading = false,
  title,
  tutorialId,
  onClick,
  className = '',
}) {
  const isPrimary = variant === 'primary';

  const primaryStyle =
    isPrimary && !disabled
      ? {
          backgroundColor: accent?.buttonBg || '#3E3126',
          color: accent?.buttonText || '#FAF6EC',
          boxShadow: `0 10px 22px -12px ${accent?.shadowTint || 'rgba(62,49,38,0.45)'}`,
        }
      : undefined;

  return (
    <button
      type="button"
      data-tutorial={tutorialId}
      disabled={disabled || loading}
      onClick={onClick}
      title={title}
      style={primaryStyle}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-display font-bold transition duration-150 ${
        isPrimary
          ? disabled || loading
            ? 'cursor-not-allowed bg-[#E6DFCE] px-8 py-3 text-sm text-[#8C7D6B] opacity-75'
            : 'px-8 py-3 text-sm hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 active:scale-[0.97]'
          : 'bg-[#FAF6EC] px-4 py-3 text-xs text-[#3E3126] shadow-[0_6px_16px_-10px_rgb(62_49_38/0.3)] hover:-translate-y-0.5 hover:bg-[#FFFDF7] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45'
      } ${className}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
