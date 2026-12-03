import { FlaskConical } from 'lucide-react';
import GameIcon from '../assets/GameIcon';
import { useGame } from '../../context/useGame';

const MODES = [
  { id: 'Forage', label: 'Forage', icon: 'forage', accent: 'bg-[#10B981] text-white' },
  { id: 'Cook', label: 'Cook', icon: 'cook', accent: 'bg-[#EA580C] text-white' },
  { id: 'Cafe', label: 'Cafe', icon: 'cafe', accent: 'bg-[#F59E0B] text-amber-950' },
  { id: 'Apothecary', label: 'Apothecary', icon: FlaskConical, accent: 'bg-[#7C3AED] text-white' },
];

export default function ModeBar() {
  const { state, setActiveMode } = useGame();

  return (
    <nav
      aria-label="Game Mode Switcher"
      className="pointer-events-auto flex items-center gap-1.5 rounded-full border-2 border-b-4 border-amber-900 bg-[#FFFBEB]/95 p-1.5 shadow-xl backdrop-blur-sm"
    >
      {MODES.map(({ id, label, icon: Icon, accent }) => {
        const active = state.activeMode === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActiveMode(id)}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition sm:px-4 sm:text-sm ${
              active
                ? `border-2 border-amber-950 shadow-sm ${accent}`
                : 'border-2 border-transparent text-amber-900 hover:bg-[#FEF3C7]'
            }`}
          >
            {typeof Icon === 'string' ? (
              <GameIcon name={Icon} className="h-4 w-4" />
            ) : (
              <Icon className="h-4 w-4" />
            )}
            <span className="font-display">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
