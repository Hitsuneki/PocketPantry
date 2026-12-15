export const SIM_TICK_MS = 1500;
export const OVERWORK_THRESHOLD_MS = 180_000;
export const OVERWORK_STAMINA_RATIO = 0.15;
export const OVERWORK_STAT_MULTIPLIER = 0.5;

export const REST_MIN_DURATION_MS = 15_000;
export const REST_MS_PER_STAMINA = 450;

export const CASHIER_PROCESS_TICKS = 3;
export const TIPS_CAP_PER_LEVEL = 100;

/**
 * Tip jar maximum capacity increases with staff level.
 */
export function getStaffTipsCap(member) {
  const level = Math.max(1, Number(member?.level) || 1);
  const baseCap = Math.max(100, Number(member?.baseTipsCap ?? member?.tipsCap) || 500);
  return baseCap + (level - 1) * TIPS_CAP_PER_LEVEL;
}

/**
 * Staff earn modest performance incentives rather than large flat tips,
 * so the tip jar takes longer to fill and scales gracefully with level.
 */
export function getStaffIncentiveAmount(member, { isCombo = false } = {}) {
  const level = Math.max(1, Number(member?.level) || 1);
  const baseIncentive = 1 + Math.floor((level - 1) / 5);
  const roleEdge = (member?.tipBonus || 0) >= 10 || (member?.cleanGold || 0) >= 16 ? 1 : 0;
  const comboEdge = isCombo ? 1 : 0;
  const raw = baseIncentive + roleEdge + comboEdge;
  if (member?.overworked) {
    return Math.max(1, Math.floor(raw * OVERWORK_STAT_MULTIPLIER));
  }
  return raw;
}

/**
 * Duration in milliseconds for Send to Rest to fully recover stamina and clear overwork.
 */
export function getStaffRestDurationMs(member) {
  const maxStamina = Math.max(1, Number(member?.maxStamina) || 100);
  const currentStamina = Math.max(0, Math.min(maxStamina, Number(member?.stamina ?? maxStamina)));
  const missing = Math.max(0, maxStamina - currentStamina);
  return Math.max(REST_MIN_DURATION_MS, Math.ceil(missing * REST_MS_PER_STAMINA));
}

/**
 * Gold cost for instant Recover Stamina.
 * Returns 0 when the staff member has full stamina, is not resting, and is not overworked.
 */
export function getStaminaRecoveryCost(member) {
  if (!member?.hired) return 0;
  const maxStamina = Math.max(1, Number(member.maxStamina) || 100);
  const currentStamina = Math.max(0, Math.min(maxStamina, Number(member.stamina ?? maxStamina)));
  const missing = Math.max(0, maxStamina - currentStamina);
  const needsRecovery = missing > 0 || member.status === 'Resting' || Boolean(member.overworked);
  if (!needsRecovery) return 0;

  const level = Math.max(1, Number(member.level) || 1);
  const overworkSurcharge = member.overworked ? 15 : 0;
  return Math.max(25, Math.round(missing * 0.45 + (level - 1) * 5 + overworkSurcharge));
}

/**
 * Effective stat bonuses provided by a staff member, reduced when Overworked.
 */
export function getStaffEffectiveStats(member) {
  const level = Math.max(1, Number(member?.level) || 1);
  const mult = member?.overworked ? OVERWORK_STAT_MULTIPLIER : 1;

  const rawCookBonusPct = Math.min(30, (member?.cookBonusPct || 2) + (level - 1) * 0.5);
  const rawGoldBonusPct = (member?.goldBonusPct || 12) + (level - 1) * 6;
  const rawSpeedBonusPct = Math.min(50, (member?.speedBonusPct || 15) + (level - 1) * 5);
  const rawCleanGold = (member?.cleanGold || 12) + (level - 1) * 3;
  const rawCleanRep = (member?.cleanRep || 2) + (level - 1);

  return {
    multiplier: mult,
    cookBonusPct: +(rawCookBonusPct * mult).toFixed(1),
    goldBonusPct: Math.round(rawGoldBonusPct * mult),
    speedBonusPct: Math.round(rawSpeedBonusPct * mult),
    cleanGold: Math.max(1, Math.round(rawCleanGold * mult)),
    cleanRep: Math.max(1, Math.round(rawCleanRep * mult)),
  };
}

/**
 * How much time (ms) remains on a resting countdown, or 0 if not on an active timer.
 */
export function getRestRemainingMs(member, nowTs = Date.now()) {
  if (member?.status !== 'Resting' || !member?.restEndsAt) return 0;
  return Math.max(0, Number(member.restEndsAt) - nowTs);
}

/**
 * Endurance-scaled continuous work threshold before a staff member becomes Overworked.
 */
export function getOverworkThresholdMs(member) {
  const level = Math.max(1, Number(member?.level) || 1);
  return Math.round(OVERWORK_THRESHOLD_MS * (1 + (level - 1) * 0.01));
}
