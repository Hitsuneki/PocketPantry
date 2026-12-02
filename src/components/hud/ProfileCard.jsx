import { Coins, Sparkles } from 'lucide-react';
import { useGame } from '../../context/useGame';

function CritterAvatar() {
  return (
    <svg width="46" height="46" viewBox="0 0 46 46" className="shrink-0">
      <circle cx="23" cy="23" r="21" fill="#FDE68A" stroke="#78350F" strokeWidth="2.5" />
      {/* Ears */}
      <circle cx="12" cy="14" r="5" fill="#D97706" stroke="#451A03" strokeWidth="2" />
      <circle cx="34" cy="14" r="5" fill="#D97706" stroke="#451A03" strokeWidth="2" />
      {/* Face */}
      <circle cx="23" cy="24" r="12" fill="#FEF3C7" stroke="#451A03" strokeWidth="2" />
      {/* Chef Baker Hat */}
      <path d="M14 14 C14 7, 32 7, 32 14 Z" fill="#FFFBEB" stroke="#78350F" strokeWidth="1.8" />
      {/* Eyes & Blush */}
      <circle cx="19" cy="23" r="1.8" fill="#451A03" />
      <circle cx="27" cy="23" r="1.8" fill="#451A03" />
      <ellipse cx="16" cy="26.5" rx="2.2" ry="1.2" fill="#FB7185" opacity="0.7" />
      <ellipse cx="30" cy="26.5" rx="2.2" ry="1.2" fill="#FB7185" opacity="0.7" />
      <path d="M21 26.5 Q23 28.5 25 26.5" fill="none" stroke="#451A03" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default function ProfileCard() {
  const { state, bonuses } = useGame();
  const { player } = state;
  const xpPct = Math.min(100, Math.round((player.xp / player.xpToNext) * 100));

  return (
    <div className="pointer-events-auto flex items-center gap-3 rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FFFBEB]/95 px-3.5 py-2.5 shadow-lg backdrop-blur-sm">
      <div className="relative">
        <CritterAvatar />
        <span className="font-display absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-amber-900 bg-[#F59E0B] px-2 py-0.2 text-[11px] font-bold text-amber-950 shadow-sm">
          Lv.{player.level}
        </span>
      </div>

      <div className="min-w-[168px]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-sm font-bold tracking-wide text-amber-950">
            {player.name}
          </span>
          {bonuses.equippedPet && (
            <span className="rounded-full border border-emerald-700/40 bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
              {bonuses.equippedPet.bonusLabel}
            </span>
          )}
        </div>

        {/* Green XP Progress Bar */}
        <div className="mt-1">
          <div className="flex justify-between text-[10px] font-bold text-amber-800">
            <span>XP</span>
            <span>
              {player.xp}/{player.xpToNext}
            </span>
          </div>
          <div className="mt-0.5 h-2.5 w-full overflow-hidden rounded-full border border-amber-900 bg-[#FEF3C7]">
            <div
              className="h-full rounded-full bg-[#10B981] transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>

        {/* Gold & Reputation Counters */}
        <div className="mt-1.5 flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-amber-900/40 bg-[#FEF3C7] px-2 py-0.5 text-xs font-extrabold text-amber-950">
            <Coins className="h-3.5 w-3.5 text-[#D97706]" />
            <span>{player.gold}</span>
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-amber-900/40 bg-[#FDE68A]/70 px-2 py-0.5 text-xs font-extrabold text-amber-950">
            <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" />
            <span>{player.reputation} Rep</span>
          </div>
        </div>
      </div>
    </div>
  );
}
