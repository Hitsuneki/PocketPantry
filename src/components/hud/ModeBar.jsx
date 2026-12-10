import { Flame, FlaskConical } from 'lucide-react';
import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';

const MODES = [
  { id: 'Garden', label: 'Garden', icon: 'forage', accent: 'bg-[#10B981] text-white' },
  { id: 'Bake', label: 'Bake', icon: 'cook', accent: 'bg-[#EA580C] text-white' },
  { id: 'Cafe', label: 'Café', icon: 'cafe', accent: 'bg-[#F59E0B] text-amber-950' },
  { id: 'Cauldron', label: 'Cauldron', icon: FlaskConical, accent: 'bg-[#7C3AED] text-white' },
];

export default function ModeBar() {
  const { state, setActiveMode } = useGame();

  return (
    <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border-2 border-b-4 border-amber-900 bg-[#FFFBEB]/95 p-1.5 shadow-xl">
      {MODES.map(({ id, label, icon, accent }) => {
        const Icon = typeof icon === 'string' ? null : icon;
        const active = state.activeMode === id;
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
            onClick={() => setActiveMode(id)}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition sm:px-4 sm:text-sm ${
              active
                ? `${accent} border-2 border-amber-950 shadow-sm`
                : 'text-amber-950 hover:bg-[#FEF3C7]'
            }`}
          >
            {typeof icon === 'string' ? (
              <GameIcon name={icon} className="h-4 w-4" />
            ) : id === 'Bake' ? (
              <Flame className="h-4 w-4" />
            ) : (
              <Icon className="h-4 w-4" />
            )}
            <span className="font-display">{displaySubBadge || label}</span>
          </button>
        );
      })}
    </div>
  );
}
