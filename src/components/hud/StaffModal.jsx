import { useState } from 'react';
import {
  ArrowDown,
  ArrowUpCircle,
  BedDouble,
  Lock,
  Sparkles,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import { useGame } from '../../context/useGame';
import { StaffPortrait } from '../assets/IsometricSprites';
import GameIcon from '../assets/GameIcon';

const SHIFT_SLOTS = [
  { key: 'maid', label: 'Maid Pedestal', roleHint: 'Maid' },
  { key: 'cashier', label: 'Cashier Pedestal', roleHint: 'Cashier' },
  { key: 'waiter', label: 'Server / Waiter', roleHint: 'Waiter' },
  { key: 'chef', label: 'Chef Station', roleHint: 'Chef' },
  { key: 'bonus', label: 'Bonus Shift', roleHint: 'Any Role' },
];

const ROLE_BADGE_COLORS = {
  Maid: 'bg-[#4F6D4E] text-white',
  Cashier: 'bg-[#7C3AED] text-white',
  Waiter: 'bg-[#C86D51] text-white',
  Chef: 'bg-[#D99B52] text-[#4A3525]',
};

export default function StaffModal({ onClose }) {
  const {
    state,
    upgradeStaffMember,
    assignStaffSlot,
    toggleStaffRest,
    recoverStaffStamina,
    collectStaffTips,
    unlockBonusStaffSlot,
  } = useGame();

  const roster = state.staffRoster || [];
  const slots = state.staffSlots || {};
  const [selectedId, setSelectedId] = useState(roster[0]?.id || 'staff_pip');

  const selectedMember = roster.find((m) => m.id === selectedId) || roster[0];
  if (!selectedMember) return null;

  const assignedSlotKey = ['maid', 'cashier', 'waiter', 'chef', 'bonus'].find(
    (k) => slots[k] === selectedMember.id
  );
  const upgradeCost = selectedMember.hired
    ? selectedMember.upgradeBaseCost + (selectedMember.level - 1) * 75
    : selectedMember.hireCost;
  const canAfford = state.player.gold >= upgradeCost;
  const tipsPct = Math.min(
    100,
    Math.round((selectedMember.tipsEarned / selectedMember.tipsCap) * 100)
  );
  const staminaPct = Math.min(
    100,
    Math.round((selectedMember.stamina / selectedMember.maxStamina) * 100)
  );

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#4A3525]/50 p-3 backdrop-blur-[2px]">
      <div className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-4 border-b-8 border-[#4A3525] bg-[#F3EAD8] p-4 shadow-2xl sm:p-5">
        {/* Clipboard Top Clip & Header */}
        <div className="flex items-center justify-between border-b-2 border-[#4A3525]/20 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#4A3525] bg-[#D99B52] text-[#4A3525] shadow-sm">
              <GameIcon name="staff-management" className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#4A3525]">
                Staff Management Clipboard
              </h2>
              <p className="text-xs font-bold text-[#4A3525]/75">
                Assign your Maid, Cashier, Waiter & Chef shifts for full café automation
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border-2 border-[#4A3525] bg-[#FFFBEB] p-1.5 text-[#4A3525] hover:bg-[#FDE68A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main 2-Column Clipboard Body */}
        <div className="mt-3.5 grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          {/* Left Column: Top Working Staff Pedestals + Bottom Staff List */}
          <div className="flex min-h-0 min-w-0 flex-col justify-between gap-3">
            {/* Top Panel — Active On-Duty Roster (Working Staff) */}
            <section className="rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB] p-3.5 shadow-inner">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold uppercase tracking-wide text-[#4A3525]">
                  Working Staff • Active Shifts
                </h3>
                <span className="rounded-full border border-[#4A3525]/30 bg-[#F3EAD8] px-2.5 py-0.5 text-[11px] font-extrabold text-[#4F6D4E]">
                  {['maid', 'cashier', 'waiter', 'chef', 'bonus'].filter((k) => slots[k]).length} On Shift
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {SHIFT_SLOTS.map((slot) => {
                  const isLockedBonus = slot.key === 'bonus' && !slots.bonusUnlocked;
                  const memberId = slots[slot.key];
                  const member = roster.find((m) => m.id === memberId);
                  const isSelected = member && selectedMember.id === member.id;

                  if (isLockedBonus) {
                    const bonusCost = slots.bonusUnlockCost || 450;
                    return (
                      <button
                        key={slot.key}
                        type="button"
                        onClick={unlockBonusStaffSlot}
                        className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#4A3525]/45 bg-[#F3EAD8]/70 p-2.5 text-center transition hover:bg-[#FDE68A]/50 cursor-pointer"
                      >
                        <Lock className="h-5 w-5 text-[#4A3525]/70" />
                        <span className="mt-1 font-display text-xs font-bold text-[#4A3525]">
                          Expand Slot
                        </span>
                        <span className="mt-1 rounded-lg border border-[#4A3525] bg-[#D99B52] px-2 py-0.5 text-[10px] font-extrabold text-[#4A3525]">
                          {bonusCost}G
                        </span>
                      </button>
                    );
                  }

                  return (
                    <div
                      key={slot.key}
                      onClick={() => member && setSelectedId(member.id)}
                      className={`relative flex flex-col items-center rounded-2xl border-2 p-2 text-center transition ${
                        member ? 'cursor-pointer' : ''
                      } ${
                        isSelected
                          ? 'border-[#4A3525] bg-[#FDE68A]/80 ring-2 ring-[#C86D51]'
                          : 'border-[#4A3525]/40 bg-[#F3EAD8]/70 hover:bg-[#F3EAD8]'
                      }`}
                    >
                      {isSelected && (
                        <ArrowDown className="absolute -top-3 left-1/2 h-4 w-4 -translate-x-1/2 animate-bounce text-[#C86D51]" />
                      )}

                      <span className="text-[10px] font-extrabold uppercase text-[#4A3525]/75">
                        {slot.roleHint}
                      </span>

                      {member ? (
                        <>
                          <div className="my-1">
                            <StaffPortrait member={member} size={48} />
                          </div>
                          <div className="truncate font-display text-xs font-bold text-[#4A3525]">
                            {member.name}
                          </div>
                          <span
                            className={`mt-1 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                              member.status === 'Resting'
                                ? 'bg-stone-200 text-stone-700'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {member.status}
                          </span>
                        </>
                      ) : (
                        <div className="my-4 text-[11px] font-bold text-[#4A3525]/55">
                          Empty Pedestal
                        </div>
                      )}

                      {/* Wooden Pedestal Stand */}
                      <div className="mt-2 h-2.5 w-full rounded-lg border border-[#4A3525] bg-[#D99B52]" />
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Bottom Panel — Staff Roster (Staff List) */}
            <section className="rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB] p-3.5 shadow-inner">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold uppercase tracking-wide text-[#4A3525]">
                  Staff List • Woodland Roster
                </h3>
                <span className="text-[11px] font-bold text-[#4A3525]/70">
                  {roster.filter((m) => m.hired).length}/{roster.length} Hired
                </span>
              </div>

              <div className="cozy-scroll flex gap-2.5 overflow-x-auto pb-1">
                {roster.map((member) => {
                  const selected = selectedMember.id === member.id;
                  const onShift = ['maid', 'cashier', 'waiter', 'chef', 'bonus'].some(
                    (k) => slots[k] === member.id
                  );

                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setSelectedId(member.id)}
                      className={`relative flex w-[132px] shrink-0 cursor-pointer flex-col items-center rounded-2xl border-2 p-2.5 text-center transition ${
                        selected
                          ? 'border-[#4A3525] bg-[#FDE68A] shadow-md'
                          : member.hired
                            ? 'border-[#4A3525]/45 bg-[#F3EAD8]/70 hover:bg-[#F3EAD8]'
                            : 'border-dashed border-[#4A3525]/35 bg-stone-100/80 hover:bg-[#F3EAD8]/60'
                      }`}
                    >
                      <span className="absolute left-2 top-1.5 text-[9px] font-extrabold text-[#4A3525]/65">
                        #{member.code}
                      </span>

                      {member.hired && member.status === 'Resting' && (
                        <span className="absolute right-2 top-1.5 rounded bg-indigo-100 px-1 text-[9px] font-extrabold text-indigo-800">
                          Zzz
                        </span>
                      )}
                      {onShift && member.status !== 'Resting' && (
                        <span className="absolute right-2 top-1.5 h-2.5 w-2.5 rounded-full border border-[#4A3525] bg-[#10B981]" />
                      )}

                      <div className="mt-2">
                        <StaffPortrait member={member} size={46} />
                      </div>
                      <div className="mt-1 truncate w-full font-display text-xs font-bold text-[#4A3525]">
                        {member.name}
                      </div>
                      <span
                        className={`mt-1 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                          ROLE_BADGE_COLORS[member.role] || 'bg-amber-800 text-white'
                        }`}
                      >
                        {member.role} {member.hired ? `Lv.${member.level}` : '• Hire'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Panel — Selected Staff Inspector Card */}
          <aside className="flex flex-col justify-between rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB] p-4 shadow-md">
            <div>
              <div className="flex items-start gap-3 border-b-2 border-[#4A3525]/15 pb-3">
                <StaffPortrait member={selectedMember} size={68} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        ROLE_BADGE_COLORS[selectedMember.role]
                      }`}
                    >
                      {selectedMember.role}
                    </span>
                    <span className="text-[11px] font-extrabold text-[#4A3525]/65">
                      #{selectedMember.code}
                    </span>
                  </div>
                  <h3 className="mt-1 truncate font-display text-lg font-bold text-[#4A3525]">
                    {selectedMember.name}
                  </h3>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#4A3525]/75">
                    <span>
                      {selectedMember.species} • Lv.{selectedMember.level} / 30
                    </span>
                    {selectedMember.level >= 30 ? (
                      <span className="rounded-full border border-[#4A3525] bg-[#D99B52] px-1.5 py-0.2 text-[9px] font-extrabold text-[#4A3525]">
                        MAX LV. 30
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#F3EAD8] px-1.5 py-0.2 text-[9px] font-extrabold text-[#4F6D4E]">
                        XP {selectedMember.staffXp || 0}/100
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#4A3525]/85">
                {selectedMember.description}
              </p>
              {selectedMember.role === 'Chef' && (
                <div className="mt-2 rounded-xl border-2 border-[#D99B52] bg-[#FEF3C7] px-3 py-2 text-xs font-extrabold text-[#4A3525]">
                  Cook Speed Bonus: -{(2 + (selectedMember.level - 1) * 0.5).toFixed(1)}%
                </div>
              )}

              {/* Tips / Incentives Bar */}
              <div className="mt-3 rounded-xl border-2 border-[#4A3525]/25 bg-[#F3EAD8] p-2.5">
                <div className="flex items-center justify-between text-xs font-extrabold text-[#4A3525]">
                  <span className="flex items-center gap-1">
                    <GameIcon name="gold" className="h-3.5 w-3.5" />
                    Tips / Incentives: {selectedMember.tipsEarned} / {selectedMember.tipsCap}
                  </span>
                  {selectedMember.tipsEarned > 0 && (
                    <button
                      type="button"
                      onClick={() => collectStaffTips(selectedMember.id)}
                      className="cursor-pointer rounded-lg border border-[#4A3525] bg-[#8EA276] px-2 py-0.5 text-[10px] font-extrabold text-white hover:bg-[#4F6D4E]"
                    >
                      Collect
                    </button>
                  )}
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border border-[#4A3525]/40 bg-[#FFFBEB]">
                  <div
                    className="h-full rounded-full bg-[#D99B52] transition-all"
                    style={{ width: `${tipsPct}%` }}
                  />
                </div>
              </div>

              {/* Stamina & Capacity */}
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-[#4A3525]/25 bg-[#F3EAD8]/75 p-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#4A3525]">
                    <span className="flex items-center gap-1">
                      <Zap className="h-3 w-3 text-[#4F6D4E]" />
                      Stamina
                    </span>
                    <span>
                      {selectedMember.stamina}/{selectedMember.maxStamina}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full border border-[#4A3525]/30 bg-[#FFFBEB]">
                    <div
                      className="h-full rounded-full bg-[#4F6D4E]"
                      style={{ width: `${staminaPct}%` }}
                    />
                  </div>
                  <div className="mt-1 text-[9px] font-extrabold text-[#4F6D4E]">
                    +{Math.max(0, (selectedMember.level - 1))}% Endurance
                  </div>
                </div>

                <div className="rounded-xl border border-[#4A3525]/25 bg-[#F3EAD8]/75 p-2">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-[#4A3525]">
                    <Sparkles className="h-3 w-3 text-[#C86D51]" />
                    <span>Capacity / Tasks</span>
                  </div>
                  <div className="mt-0.5 font-display text-sm font-bold text-[#4A3525]">
                    Cap {selectedMember.capacity} • {selectedMember.tasksCompleted} Done
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-3 space-y-2 border-t-2 border-[#4A3525]/15 pt-3">
              {!selectedMember.hired ? (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => upgradeStaffMember(selectedMember.id)}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#4A3525] px-4 py-2.5 text-sm font-extrabold transition ${
                    canAfford
                      ? 'cursor-pointer border-b-4 bg-[#8EA276] text-white hover:bg-[#4F6D4E]'
                      : 'cursor-not-allowed bg-stone-200 text-stone-500'
                  }`}
                >
                  <UserCheck className="h-4 w-4" />
                  <span>Hire {selectedMember.role} ({upgradeCost} Gold)</span>
                </button>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        assignStaffSlot(selectedMember.role.toLowerCase(), selectedMember.id)
                      }
                      className={`flex cursor-pointer items-center justify-center gap-1 rounded-xl border-2 border-b-4 border-[#4A3525] px-2.5 py-2 text-xs font-extrabold transition ${
                        assignedSlotKey === selectedMember.role.toLowerCase()
                          ? 'bg-[#4F6D4E] text-white'
                          : 'bg-[#8EA276] text-white hover:bg-[#4F6D4E]'
                      }`}
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>
                        {assignedSlotKey ? 'On Shift' : `Assign ${selectedMember.role}`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleStaffRest(selectedMember.id)}
                      className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border-2 border-b-4 border-[#4A3525] bg-[#F3EAD8] px-2.5 py-2 text-xs font-extrabold text-[#4A3525] hover:bg-[#FDE68A]"
                    >
                      <BedDouble className="h-3.5 w-3.5" />
                      <span>
                        {selectedMember.status === 'Resting' ? 'Wake / Work' : 'Rest'}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!canAfford || selectedMember.level >= 30}
                      onClick={() => upgradeStaffMember(selectedMember.id)}
                      className={`flex items-center justify-center gap-1 rounded-xl border-2 border-[#4A3525] px-2.5 py-2 text-xs font-extrabold transition ${
                        canAfford && selectedMember.level < 30
                          ? 'cursor-pointer border-b-4 bg-[#D99B52] text-[#4A3525] hover:bg-amber-400'
                          : 'cursor-not-allowed bg-stone-200 text-stone-500'
                      }`}
                    >
                      <ArrowUpCircle className="h-3.5 w-3.5" />
                      <span>{selectedMember.level >= 30 ? 'MAX LV. 30' : `Upgrade (${upgradeCost}G)`}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => recoverStaffStamina(selectedMember.id)}
                      className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border-2 border-b-4 border-[#4A3525] bg-[#C86D51] px-2.5 py-2 text-xs font-extrabold text-white hover:bg-orange-700"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>Recover Stamina</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
