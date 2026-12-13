import GameIcon from '../assets/GameIcon';
import { useGame } from '../../context/useGame';
import { playSfx } from '../../utils/soundFx';

export default function CozyCloseButton({ onClick, label = 'Close', className = '' }) {
  const { state } = useGame();
  return (
    <button
      type="button"
      onClick={() => {
        playSfx('hud-back', state.settings);
        onClick?.();
      }}
      aria-label={label}
      title={`${label} (Esc)`}
      className={`cozy-icon-btn h-10 w-10 text-ink-soft ${className}`}
    >
      <GameIcon name="topbar-close" className="h-5 w-5" />
    </button>
  );
}
