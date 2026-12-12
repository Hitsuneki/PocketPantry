/**
 * Waiter tray: number of distinct slots (one recipe per slot, grouped by
 * Coffee / Dish / Pantry category) and how many portions fit in each slot.
 * Both grow as the waiter levels up.
 */
export function getWaiterCarryLimits(waiter) {
  const level = Math.max(1, Number(waiter?.level) || 1);
  return {
    slots: Math.min(6, 2 + Math.floor((level - 1) / 4)),
    perSlot: Math.min(8, 2 + Math.floor((level - 1) / 3)),
  };
}
