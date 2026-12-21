import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';

const MODES = [
  { id: 'Garden', label: 'Garden', icon: 'mode-garden', hotkey: '1' },
  { id: 'Bake', label: 'Workspace', icon: 'mode-bake', hotkey: '2' },
  { id: 'Cafe', label: 'Café', icon: 'mode-cafe', hotkey: '3' },
];

export default function ModeBar() {
  const { state, setActiveMode } = useGame();

  const workspaceSubLabel =
    state.activeMode === 'Cauldron'
      ? state.alchemySubView === 'runes'
        ? 'Rune'
        : 'Brew'
      : state.activeMode === 'Bake'
        ? state.kitchenSubView === 'cook'
          ? 'Cook'
          : 'Bake'
        : null;

  return (
    <nav
      aria-label="Game modes"
      className="cozy-float pointer-events-auto flex items-center gap-1 rounded-full p-1.5"
    >
      {MODES.map(({ id, label, icon, hotkey }) => {
        const isWorkspace = id === 'Bake';
        const active = isWorkspace
          ? state.activeMode === 'Bake' || state.activeMode === 'Cauldron'
          : state.activeMode === id;
        const displayLabel = isWorkspace && active && workspaceSubLabel ? workspaceSubLabel : label;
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
            <span className="font-display">{displayLabel}</span>
            {active && (
              <span aria-hidden className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-honey" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
