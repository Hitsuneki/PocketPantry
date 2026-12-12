import { Flame, FlaskConical } from 'lucide-react';
import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';

const MODES = [
  { id: 'Garden', label: 'Garden', icon: 'forage', hotkey: '1' },
  { id: 'Bake', label: 'Bake', icon: Flame, hotkey: '2' },
  { id: 'Cafe', label: 'Café', icon: 'cafe', hotkey: '3' },
  { id: 'Cauldron', label: 'Cauldron', icon: FlaskConical, hotkey: '4' },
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
        const displaySubBadge =
          active && id === 'Bake' && state.kitchenSubView === 'cook'
            ? 'Cook'
            : active && id === 'Cauldron' && state.alchemySubView === 'runes'
              ? 'Runes'
              : null;
        const Icon = typeof icon === 'string' ? null : icon;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActiveMode(id)}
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
              {Icon ? (
                <Icon className="h-4 w-4" strokeWidth={2.5} />
              ) : (
                <GameIcon name={icon} className={`h-4 w-4 ${active ? 'brightness-[1.8] saturate-50' : ''}`} />
              )}
            </span>
            <span className="font-display">{displaySubBadge || label}</span>
            {active && (
              <span aria-hidden className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-honey" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
