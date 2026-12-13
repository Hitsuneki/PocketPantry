import { useState } from 'react';
import { createPortal } from 'react-dom';
import GameIcon from '../assets/GameIcon';
import { useGame } from '../../context/useGame';
import ProfileModal from '../modals/ProfileModal';
import { playSfx } from '../../utils/soundFx';

export function CritterAvatar({ size = 46 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 46 46" className="shrink-0">
      <circle cx="23" cy="23" r="22" fill="#EAE3D2" />
      {/* Ears */}
      <circle cx="12" cy="14" r="5" fill="#D9A46A" />
      <circle cx="34" cy="14" r="5" fill="#D9A46A" />
      <circle cx="12" cy="14" r="2.4" fill="#F4C9B8" />
      <circle cx="34" cy="14" r="2.4" fill="#F4C9B8" />
      {/* Face */}
      <circle cx="23" cy="25" r="12.5" fill="#E3B27C" />
      <ellipse cx="23" cy="29" rx="7" ry="5" fill="#FAF0DF" />
      {/* Chef Baker Hat */}
      <path d="M13.5 15 C12 8, 18 5.5, 23 8 C28 5.5, 34 8, 32.5 15 Z" fill="#FAF6EC" />
      <rect x="14" y="13.5" width="18" height="3.4" rx="1.7" fill="#F5C754" />
      {/* Eyes & Blush */}
      <circle cx="18.6" cy="24" r="1.7" fill="#3E3126" />
      <circle cx="27.4" cy="24" r="1.7" fill="#3E3126" />
      <ellipse cx="15.5" cy="27.5" rx="2.2" ry="1.2" fill="#F2A08C" opacity="0.75" />
      <ellipse cx="30.5" cy="27.5" rx="2.2" ry="1.2" fill="#F2A08C" opacity="0.75" />
      <path d="M21 28.5 Q23 30.3 25 28.5" fill="none" stroke="#3E3126" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export default function ProfileCard() {
  const { state, bonuses } = useGame();
  const { player } = state;
  const [profileOpen, setProfileOpen] = useState(false);

  const xpPct = Math.min(100, Math.round((player.xp / player.xpToNext) * 100));

  return (
    <>
      <button
        type="button"
        data-tutorial="hud-profile"
        onClick={() => {
          playSfx('hud-open', state.settings);
          setProfileOpen(true);
        }}
        aria-label="Open Baker Passport & Stats"
        title="View Baker Passport & Stats"
        className="cozy-float pointer-events-auto flex items-center gap-3 rounded-full py-2 pl-2 pr-5 text-left transition hover:-translate-y-0.5 hover:bg-cream-light"
      >
        <div className="relative">
          <CritterAvatar />
          <GameIcon name="profile-frame" className="absolute -left-1 -top-1 h-12 w-12" />
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-honey px-2 text-[10px] font-black leading-[16px] text-espresso ring-2 ring-cream-light">
            Lv.{player.level}
          </span>
        </div>

        <div className="min-w-[176px]">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-display text-sm font-bold text-espresso">{player.name}</span>
            {bonuses.equippedPet && (
              <span
                title="Equipped pet bonus"
                className="truncate rounded-full bg-sage-soft px-2 py-0.5 text-[10px] font-extrabold text-sage-deep"
              >
                {bonuses.equippedPet.bonusLabel}
              </span>
            )}
          </div>

          {/* XP Progress */}
          <div className="mt-1 flex items-center gap-2">
            <div className="cozy-track h-2 flex-1">
              <span style={{ width: `${xpPct}%` }} />
            </div>
            <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold tabular-nums text-taupe">
              <GameIcon name="xp" className="h-3 w-3" />
              {player.xp}/{player.xpToNext}
            </span>
          </div>

          {/* Gold, Platinum & Reputation */}
          <div className="mt-1.5 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-cocoa py-0.5 pl-1 pr-2.5 text-xs font-extrabold text-cream-light">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-honey">
                <GameIcon name="gold" className="h-3 w-3" />
              </span>
              <span className="tabular-nums">{Number(player.gold).toLocaleString()}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#435244] py-0.5 pl-1.5 pr-2 text-xs font-extrabold text-cream-light" title="Platinum Coins">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#d8d4c2] text-[9px] font-black text-[#435244]">P</span>
              <span className="tabular-nums">{Number(player.platinumCoins || 0).toLocaleString()}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slot py-0.5 pl-1.5 pr-2.5 text-xs font-extrabold text-ink-soft">
              <GameIcon name="reputation" className="h-3.5 w-3.5" />
              <span className="tabular-nums">{player.reputation}</span>
              <span className="text-taupe">Rep</span>
            </span>
          </div>
        </div>
      </button>

      {profileOpen &&
        createPortal(
          <ProfileModal
            open={profileOpen}
            onClose={() => setProfileOpen(false)}
            avatar={<CritterAvatar size={68} />}
          />,
          document.body
        )}
    </>
  );
}
