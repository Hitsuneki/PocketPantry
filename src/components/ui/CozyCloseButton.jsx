import GameIcon from '../assets/GameIcon';

export default function CozyCloseButton({ onClick, label = 'Close', className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={`${label} (Esc)`}
      className={`cozy-icon-btn h-10 w-10 text-ink-soft ${className}`}
    >
      <GameIcon name="topbar-close" className="h-5 w-5" />
    </button>
  );
}
