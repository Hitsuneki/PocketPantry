import { OVERWORK_STAT_MULTIPLIER } from './staffMechanics';

/**
 * Waiter tray: number of distinct slots (one recipe per slot, grouped by
 * Pastry / Coffee / Dish / Pantry category) and how many portions fit in each slot.
 * Both grow as the waiter levels up; Overworked debuff reduces tray capacity.
 */
export function getWaiterCarryLimits(waiter) {
  const level = Math.max(1, Number(waiter?.level) || 1);
  const baseSlots = Math.min(6, 2 + Math.floor((level - 1) / 4));
  const basePerSlot = Math.min(8, 2 + Math.floor((level - 1) / 3));
  if (waiter?.overworked) {
    return {
      slots: Math.max(1, Math.floor(baseSlots * OVERWORK_STAT_MULTIPLIER)),
      perSlot: Math.max(1, Math.floor(basePerSlot * OVERWORK_STAT_MULTIPLIER)),
    };
  }
  return {
    slots: baseSlots,
    perSlot: basePerSlot,
  };
}
