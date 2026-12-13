import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';
import { Lock } from 'lucide-react';

const MODES = [
  { id: 'Garden', label: 'Garden', icon: 'mode-garden', hotkey: '1' },
  { id: 'Bake', label: 'Bake', icon: 'mode-bake', hotkey: '2' },
  { id: 'Cafe', label: 'Café', icon: 'mode-cafe', hotkey: '3' },
  { id: 'Cauldron', label: 'Cauldron', icon: 'mode-cauldron', hotkey: '4' },
];

export default function ModeBar() {
  const { state, setActiveMode } = useGame();

  return (
    <nav
      aria-label="Game modes"
      className="cozy-float pointer-events-auto flex items-center gap-1 rounded-full p-1.5"
    >
      {MODES.map(({ id, label, icon, hotkey }) => {
        const active = state.activeMode === id;
        const locked = id === 'Cauldron' && state.player.level < 3 && !state.devUnlocksActive;
        const displaySubBadge =
          active && id === 'Bake' && state.kitchenSubView === 'cook'
            ? 'Cook'
            : active && id === 'Cauldron' && state.alchemySubView === 'runes'
              ? 'Runes'
              : null;
        return (
          <button
            key={id}
            type="button"
            data-tutorial={icon}
            onClick={() => {
              setActiveMode(id);
            }}
            aria-current={active ? 'page' : undefined}
            title={`${label} (${hotkey})`}
            className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-extrabold transition-all duration-200 sm:px-4 sm:text-sm ${
              active ? 'bg-cocoa text-cream-light' : 'text-ink-soft hover:bg-slot'
            }`}
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full ${
                active ? 'bg-cream-light/15' : 'bg-transparent'
              }`}
            >
              <GameIcon name={icon} className={`h-4 w-4 ${active ? 'brightness-[1.8] saturate-50' : ''}`} />
            </span>
            <span className="font-display">{displaySubBadge || label}</span>
            {locked && <span className="rounded-full bg-cream-light px-1.5 py-0.5 text-[9px] font-black text-espresso">Lv.3 <Lock className="inline h-2.5 w-2.5" /></span>}
            {active && (
              <span aria-hidden className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-honey" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
