import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  BedDouble,
  Clock,
  Lock,
  Sparkles,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { useGame } from '../../context/useGame';
import { getWaiterCarryLimits } from '../../utils/staffCarry';
import {
  TIPS_CAP_PER_LEVEL,
  getOverworkThresholdMs,
  getRestRemainingMs,
  getStaffEffectiveStats,
  getStaffRestDurationMs,
  getStaffTipsCap,
  getStaminaRecoveryCost,
} from '../../utils/staffMechanics';
import { StaffPortrait } from '../assets/IsometricSprites';
import GameIcon from '../assets/GameIcon';
import CozyModal from '../ui/CozyModal';
import CozyGoldPill from '../ui/CozyGoldPill';

const SHIFT_SLOTS = [
  { key: 'maid', label: 'Maid' },
  { key: 'cashier', label: 'Cashier' },
  { key: 'waiter', label: 'Waiter' },
  { key: 'chef', label: 'Chef' },
  { key: 'bonus', label: 'Bonus' },
];

const ROLE_TONES = {
  Maid: 'bg-sage-soft text-sage-deep',
  Cashier: 'bg-lilac-soft text-espresso',
  Waiter: 'bg-coral-soft text-espresso',
  Chef: 'bg-honey-soft text-espresso',
};

function SpecRow({ label, value, accent }) {
  return (
    <div className="cozy-ruled flex items-baseline justify-between gap-4 py-2.5 text-sm last:border-b-0">
      <span className="font-bold text-taupe">{label}</span>
      <span className={`text-right font-extrabold ${accent || 'text-espresso'}`}>{value}</span>
    </div>
  );
}

export default function StaffModal({ onClose }) {
  const {
    state,
    now,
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

  const activeSlotKeys = ['maid', 'cashier', 'waiter', 'chef', 'bonus'];
  const onShiftCount = activeSlotKeys.filter((k) => slots[k]).length;
  const hiredCount = roster.filter((m) => m.hired).length;

  const assignedSlotKey = activeSlotKeys.find((k) => slots[k] === selectedMember.id);
  const upgradeCost = selectedMember.hired
    ? selectedMember.upgradeBaseCost + (selectedMember.level - 1) * 75
    : selectedMember.hireCost;
  const canAfford = state.player.gold >= upgradeCost;
  const effectiveTipsCap = getStaffTipsCap(selectedMember);
  const tipsPct = Math.min(100, Math.round(((selectedMember.tipsEarned || 0) / effectiveTipsCap) * 100));
  const maxStam = Math.max(1, Number(selectedMember.maxStamina) || 100);
  const currentStam = Math.max(0, Math.min(maxStam, Number(selectedMember.stamina ?? maxStam)));
  const displayStamina = currentStam >= maxStam ? maxStam : Math.floor(currentStam);
  const staminaPct = Math.max(0, Math.min(100, (currentStam / maxStam) * 100));
  const restRemainingMs = getRestRemainingMs(selectedMember, now);
  const restRemainingSec = Math.ceil(restRemainingMs / 1000);
  const restPreviewSec = Math.ceil(getStaffRestDurationMs(selectedMember) / 1000);
  const recoveryCost = getStaminaRecoveryCost(selectedMember);
  const needsStaminaRecovery = recoveryCost > 0;
  const canAffordRecovery = needsStaminaRecovery && state.player.gold >= recoveryCost;
  const effectiveStats = getStaffEffectiveStats(selectedMember);
  const overworkPct = Math.min(
    100,
    Math.round(((selectedMember.workedMs || 0) / getOverworkThresholdMs(selectedMember)) * 100)
  );

  return (
    <CozyModal
      onClose={onClose}
      pattern
      size="full"
      title="Staff Roster"
      icon={<Users className="h-5 w-5 text-espresso" strokeWidth={2.3} />}
      className="h-[min(88vh,820px)]"
      bodyClassName="flex flex-col overflow-y-hidden! px-6 pb-6 sm:px-8 sm:pb-8"
      headerRight={
        <div className="flex items-center gap-2.5">
          <span className="hidden rounded-full bg-cream-light px-3.5 py-1.5 text-xs font-extrabold text-ink-soft sm:inline-flex">
            {onShiftCount} On Shift · {hiredCount}/{roster.length} Hired
          </span>
          <CozyGoldPill amount={state.player.gold} />
        </div>
      }
    >
      {/* Airy Master–Detail Body */}
      <div className="mt-2 flex min-h-0 flex-1 flex-col gap-6 lg:flex-row">
        {/* Left Column: Active Shifts Medallions + Calm Vertical Roster */}
        <div className="flex min-h-0 w-full shrink-0 flex-col gap-5 lg:w-[400px]">
          {/* Active Shift Medallions */}
          <section className="shrink-0">
            <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-taupe">
              Active Shifts
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {SHIFT_SLOTS.map((slot) => {
                const isLockedBonus = slot.key === 'bonus' && !slots.bonusUnlocked;
                const memberId = slots[slot.key];
                const member = roster.find((m) => m.id === memberId);
                const isSelected = Boolean(member && selectedMember.id === member.id);

                if (isLockedBonus) {
                  const bonusCost = slots.bonusUnlockCost || 450;
                  const canUnlock = state.player.gold >= bonusCost;
                  return (
                    <button
                      key={slot.key}
                      type="button"
                      onClick={unlockBonusStaffSlot}
                      title={
                        canUnlock
                          ? `Unlock Bonus Shift for ${bonusCost} Gold`
                          : `Need ${bonusCost} Gold to unlock Bonus Shift`
                      }
                      className="flex flex-col items-center gap-1.5 rounded-2xl p-1.5 text-center transition hover:bg-cream-light/60"
                    >
                      <span
                        className={`flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-dotted-line ${
                          canUnlock ? 'bg-honey-soft/75 text-espresso' : 'bg-slot text-taupe'
                        }`}
                      >
                        <Lock className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-extrabold text-espresso">{bonusCost}G</span>
                    </button>
                  );
                }

                return (
                  <button
                    key={slot.key}
                    type="button"
                    disabled={!member}
                    onClick={() => member && setSelectedId(member.id)}
                    aria-label={member ? `Select ${member.name}` : `${slot.label} empty`}
                    className="flex flex-col items-center gap-1.5 rounded-2xl p-1.5 text-center transition hover:bg-cream-light/55 disabled:cursor-default disabled:hover:bg-transparent"
                  >
                    <span
                      className={`relative flex h-14 w-14 items-center justify-center rounded-full transition ${
                        isSelected
                          ? 'bg-cream-light ring-[2.5px] ring-honey-ring'
                          : member
                            ? 'bg-cream-light'
                            : 'cozy-slot cozy-slot-empty'
                      }`}
                    >
                      {member && <StaffPortrait member={member} size={44} />}
                      {member && (
                        <span
                          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ring-cream-light ${
                            member.status === 'Resting'
                              ? 'bg-sky-ink'
                              : member.overworked
                                ? 'bg-coral'
                                : 'bg-sage-deep'
                          }`}
                        />
                      )}
                    </span>
                    <span className="w-full truncate text-[11px] font-extrabold text-taupe">
                      {member ? member.name.split(' ')[0] : slot.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Calm Vertical Roster List */}
          <section className="flex min-h-0 flex-1 flex-col">
            <h3 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-taupe">
              Woodland Roster
            </h3>
            <div className="cozy-scroll min-h-0 flex-1 space-y-2 overflow-y-auto p-1">
              {roster.map((member) => {
                const selected = selectedMember.id === member.id;
                const onShift = activeSlotKeys.some((k) => slots[k] === member.id);

                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelectedId(member.id)}
                    className={`flex w-full items-center gap-3.5 rounded-[22px] px-4 py-3 text-left transition ${
                      selected
                        ? 'bg-cream-light ring-[2.5px] ring-honey-ring'
                        : member.hired
                          ? 'bg-card/85 hover:bg-cream-light'
                          : 'bg-card/55 opacity-85 hover:bg-cream-light hover:opacity-100'
                    }`}
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream">
                      <StaffPortrait member={member} size={40} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[15px] font-bold text-espresso">
                        {member.name}
                      </p>
                      <p className="truncate text-xs font-semibold text-taupe">
                        {member.role} · {member.hired ? `Lv.${member.level}` : `${member.hireCost}G to hire`}
                      </p>
                      {member.hired && (() => {
                        const mMax = Math.max(1, Number(member.maxStamina) || 100);
                        const mCur = Math.max(0, Math.min(mMax, Number(member.stamina ?? mMax)));
                        const mPct = Math.max(0, Math.min(100, (mCur / mMax) * 100));
                        const barColor = member.overworked || mPct <= 15
                          ? 'var(--color-coral)'
                          : member.status === 'Resting'
                            ? 'var(--color-sky-ink)'
                            : mPct <= 45
                              ? 'var(--color-honey)'
                              : 'var(--color-sage-deep)';
                        return (
                          <div className="cozy-track mt-1.5 h-1.5" title={`Stamina: ${Math.floor(mCur)} / ${mMax}`}>
                            <span style={{ width: `${mPct}%`, background: barColor }} />
                          </div>
                        );
                      })()}
                    </div>
                    <div className="shrink-0">
                      {!member.hired ? (
                        <span className="rounded-full bg-honey-soft px-2.5 py-0.5 text-[11px] font-extrabold text-espresso">
                          Hire
                        </span>
                      ) : member.status === 'Resting' ? (
                        <span className="rounded-full bg-sky-soft px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-sky-ink">
                          {getRestRemainingMs(member, now) > 0
                            ? `Rest ${Math.ceil(getRestRemainingMs(member, now) / 1000)}s`
                            : 'Resting'}
                        </span>
                      ) : member.overworked ? (
                        <span className="rounded-full bg-coral-soft px-2.5 py-0.5 text-[11px] font-extrabold text-coral">
                          Overworked
                        </span>
                      ) : member.tipsEarned > 0 ? (
                        <span
                          title={`${member.tipsEarned}G incentives ready`}
                          className="rounded-full bg-honey px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-espresso"
                        >
                          +{member.tipsEarned}G
                        </span>
                      ) : onShift ? (
                        <span
                          title="Working on shift"
                          className="block h-2.5 w-2.5 rounded-full bg-sage-deep"
                        />
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Spacious Editorial Staff Inspector */}
        <article
          key={selectedMember.id}
          className="cozy-scroll flex min-h-0 flex-1 animate-fade-in flex-col justify-between overflow-y-auto rounded-[30px] bg-cream-light px-7 py-7 sm:px-10 sm:py-9"
        >
          <div className="mx-auto w-full max-w-[540px]">
            {/* Hero */}
            <div className="flex items-center gap-5">
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-cream">
                <StaffPortrait member={selectedMember} size={68} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                      ROLE_TONES[selectedMember.role] || 'bg-slot text-espresso'
                    }`}
                  >
                    {selectedMember.role}
                  </span>
                  <span className="text-xs font-bold text-taupe">
                    {selectedMember.species} · #{selectedMember.code}
                  </span>
                  {selectedMember.overworked && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-coral px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                      <AlertTriangle className="h-3 w-3" />
                      Overworked
                    </span>
                  )}
                  {selectedMember.status === 'Resting' && restRemainingSec > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-soft px-2.5 py-0.5 text-[10px] font-extrabold tabular-nums text-sky-ink">
                      <Clock className="h-3 w-3" />
                      Resting · {restRemainingSec}s
                    </span>
                  )}
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-espresso sm:text-[28px]">
                  {selectedMember.name}
                </h2>
                <p className="mt-1 text-xs font-bold text-sage-deep">
                  {selectedMember.level >= 30
                    ? 'Max Level 30'
                    : `Level ${selectedMember.level} / 30 · XP ${selectedMember.staffXp || 0}/100`}
                </p>
              </div>
            </div>

            {/* Bio */}
            <p className="cozy-ruled mt-6 pb-6 text-[15px] font-semibold leading-relaxed text-ink-soft">
              {selectedMember.description}
            </p>

            {/* Overwork Debuff Alert */}
            {selectedMember.hired && selectedMember.overworked && (
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-coral-soft/85 px-4 py-3 text-xs font-bold text-espresso">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-coral" />
                <div>
                  <p className="font-extrabold text-coral">Overworked Debuff Active</p>
                  <p className="mt-0.5 text-ink-soft">
                    Movement speed and stat bonuses are reduced by 50%. Send to rest until the countdown finishes or pay to recover stamina.
                  </p>
                </div>
              </div>
            )}

            {/* Clean Progress Bars (Tips & Stamina) */}
            <div className="cozy-ruled grid gap-6 py-6 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                  <span className="flex items-center gap-1.5 text-taupe">
                    <GameIcon name="gold" className="h-3.5 w-3.5" />
                    <span>Tips Jar</span>
                  </span>
                  <span className="tabular-nums text-amber-ink">
                    {selectedMember.tipsEarned} / {effectiveTipsCap}G
                  </span>
                </div>
                <div className="cozy-track mt-2.5 h-2.5">
                  <span style={{ width: `${tipsPct}%` }} />
                </div>
                <p className="mt-2 text-[11px] font-bold text-taupe">
                  Incentives only · +{TIPS_CAP_PER_LEVEL}G max cap per level
                </p>
                {selectedMember.tipsEarned > 0 && (
                  <button
                    type="button"
                    onClick={() => collectStaffTips(selectedMember.id)}
                    className="cozy-pill cozy-pill-honey mt-3 px-4 py-1.5 text-xs"
                  >
                    Collect {selectedMember.tipsEarned}G
                  </button>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                  <span className="flex items-center gap-1.5 text-taupe">
                    <Zap className="h-3.5 w-3.5 text-sage-deep" />
                    <span>Stamina</span>
                  </span>
                  <span className="tabular-nums text-espresso">
                    {displayStamina} / {maxStam}
                  </span>
                </div>
                <div className="cozy-track mt-2.5 h-2.5">
                  <span
                    style={{
                      width: `${staminaPct}%`,
                      background:
                        selectedMember.overworked || staminaPct <= 15
                          ? 'var(--color-coral)'
                          : selectedMember.status === 'Resting'
                            ? 'var(--color-sky-ink)'
                            : staminaPct <= 45
                              ? 'var(--color-honey)'
                              : 'var(--color-sage-deep)',
                    }}
                  />
                </div>
                <p className="mt-2 text-[11px] font-bold text-sage-deep">
                  {selectedMember.status === 'Resting' && restRemainingSec > 0
                    ? `Recovering via rest · ${restRemainingSec}s remaining`
                    : selectedMember.overworked
                      ? 'Exhausted · Rest or Recover Stamina'
                      : `+${Math.max(0, selectedMember.level - 1)}% Endurance${assignedSlotKey ? ` · Shift fatigue ${overworkPct}%` : ''}`}
                </p>
              </div>
            </div>

            {/* Quiet Spec Rows */}
            <div className="py-4">
              <SpecRow
                label="Assignment"
                value={
                  assignedSlotKey
                    ? `${assignedSlotKey.charAt(0).toUpperCase()}${assignedSlotKey.slice(1)} Shift · ${selectedMember.status}`
                    : selectedMember.hired
                      ? 'Off Shift'
                      : 'Available to Hire'
                }
              />
              <SpecRow
                label="Workload"
                value={`Capacity ${selectedMember.capacity} · ${selectedMember.tasksCompleted} tasks done`}
              />
              {selectedMember.role === 'Maid' && (
                <SpecRow
                  label="Clean Bonus"
                  value={`+${effectiveStats.cleanGold}G · +${effectiveStats.cleanRep} Rep${selectedMember.overworked ? ' (-50%)' : ''}`}
                  accent={selectedMember.overworked ? 'text-coral' : 'text-amber-ink'}
                />
              )}
              {selectedMember.role === 'Cashier' && (
                <SpecRow
                  label="Register Bonus"
                  value={`+${effectiveStats.goldBonusPct}% Gold · -${effectiveStats.speedBonusPct}% Speed${selectedMember.overworked ? ' (-50%)' : ''}`}
                  accent={selectedMember.overworked ? 'text-coral' : 'text-amber-ink'}
                />
              )}
              {selectedMember.role === 'Waiter' && (
                <SpecRow
                  label="Tray"
                  value={`${getWaiterCarryLimits(selectedMember).slots} slots × ${getWaiterCarryLimits(selectedMember).perSlot} each${selectedMember.overworked ? ' (-50%)' : ' (Pastry / Coffee / Dish / Pantry)'}`}
                  accent={selectedMember.overworked ? 'text-coral' : 'text-amber-ink'}
                />
              )}
              {selectedMember.role === 'Chef' && (
                <SpecRow
                  label="Cook Speed Bonus"
                  value={`-${effectiveStats.cookBonusPct.toFixed(1)}%${selectedMember.overworked ? ' (-50%)' : ''}`}
                  accent={selectedMember.overworked ? 'text-coral' : 'text-amber-ink'}
                />
              )}
            </div>

            {/* Clean Action Pills */}
            <div className="mt-4 pt-2">
              {!selectedMember.hired ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => upgradeStaffMember(selectedMember.id)}
                    className={`cozy-pill w-full py-3.5 text-sm ${
                      canAfford ? 'cozy-pill-dark' : 'cozy-pill-soft'
                    }`}
                  >
                    <UserCheck className="h-4 w-4" />
                    <span>
                      Hire {selectedMember.name} · {upgradeCost}G
                    </span>
                  </button>
                  {!canAfford && (
                    <p className="text-center text-xs font-bold text-taupe">
                      Need {(upgradeCost - state.player.gold).toLocaleString()} more Gold to hire
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        assignStaffSlot(selectedMember.role.toLowerCase(), selectedMember.id)
                      }
                      className={`cozy-pill py-3 text-xs ${
                        assignedSlotKey === selectedMember.role.toLowerCase()
                          ? 'cozy-pill-dark'
                          : 'cozy-pill-sage'
                      }`}
                    >
                      <UserCheck className="h-4 w-4" />
                      <span>
                        {assignedSlotKey ? 'On Shift' : `Assign ${selectedMember.role}`}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!canAfford || selectedMember.level >= 30}
                      onClick={() => upgradeStaffMember(selectedMember.id)}
                      className={`cozy-pill py-3 text-xs ${
                        canAfford && selectedMember.level < 30
                          ? 'cozy-pill-honey'
                          : 'cozy-pill-soft'
                      }`}
                    >
                      <ArrowUpCircle className="h-4 w-4" />
                      <span>
                        {selectedMember.level >= 30 ? 'Max Level' : `Upgrade · ${upgradeCost}G`}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleStaffRest(selectedMember.id)}
                      className="cozy-pill cozy-pill-soft py-2.5 text-xs"
                    >
                      <BedDouble className="h-4 w-4" />
                      <span>
                        {selectedMember.status === 'Resting'
                          ? restRemainingSec > 0
                            ? `Wake Up (${restRemainingSec}s)`
                            : 'Wake Up'
                          : `Send to Rest · ${restPreviewSec}s`}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!canAffordRecovery}
                      title={
                        !needsStaminaRecovery
                          ? 'Already at full stamina'
                          : !canAffordRecovery
                            ? `Need ${recoveryCost} Gold for instant stamina recovery`
                            : `Instantly restore full stamina and clear overwork for ${recoveryCost}G`
                      }
                      onClick={() => recoverStaffStamina(selectedMember.id)}
                      className={`cozy-pill py-2.5 text-xs ${
                        canAffordRecovery ? 'cozy-pill-dark' : 'cozy-pill-soft'
                      }`}
                    >
                      <Zap className="h-4 w-4" />
                      <span>
                        {needsStaminaRecovery
                          ? `Recover Stamina · ${recoveryCost}G`
                          : 'Full Stamina'}
                      </span>
                    </button>
                  </div>

                  {slots.bonusUnlocked && assignedSlotKey !== 'bonus' && (
                    <button
                      type="button"
                      onClick={() => assignStaffSlot('bonus', selectedMember.id)}
                      className="cozy-pill cozy-pill-soft w-full py-2.5 text-xs"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber-ink" />
                      <span>Assign to Bonus Shift</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </article>
      </div>
    </CozyModal>
  );
}
