/**
 * Workstation cleanliness model shared by the Workspace viewport, the café
 * isometric floor, waiter automation, and appliance cook timers.
 *
 * Each of the four workstation instances (Bake, Cook, Brew, Rune) owns a
 * 0–100% meter. Operating a station builds grime; below SPEED_PENALTY_START
 * crafting slows down, and at 0% the station is locked until it is scrubbed
 * by the player or an idle Waiter.
 */

export const WORKSTATION_IDS = ['bake', 'cook', 'cauldron', 'rune'];

export const WORKSTATION_LABELS = {
  bake: 'Bake Oven',
  cook: 'Cook Stove',
  cauldron: 'Brew Cauldron',
  rune: 'Rune Altar',
};

/** Isometric café appliance that physically represents each workstation. */
export const WORKSTATION_APPLIANCE = {
  bake: 'oven',
  cook: 'stove',
  cauldron: 'coffee_machine',
  rune: null, // The Rune Altar has no café floor sprite; it lives only in the Workspace.
};

export const APPLIANCE_WORKSTATION = Object.fromEntries(
  Object.entries(WORKSTATION_APPLIANCE)
    .filter(([, appliance]) => appliance)
    .map(([stationId, appliance]) => [appliance, stationId])
);

export const MAX_CLEANLINESS = 100;
export const SPEED_PENALTY_START = 60;
export const MAX_SLOWDOWN = 0.6; // up to +60% craft / cook time just above 0%

export const GRIME_PER_CRAFT = 8;
export const GRIME_PER_EXTRA_BATCH = 2;
export const GRIME_PER_CRAFT_CAP = 20;
export const GRIME_PER_APPLIANCE_BATCH = 3;

export const PLAYER_SCRUB_AMOUNT = 25;
export const MAID_WORKSTATION_DIRT_THRESHOLD = 70; // dirtLevel >= 70% (cleanliness <= 30%)
export const WAITER_SCRUB_THRESHOLD = 70; // legacy alias

export function getDirtLevel(cleanliness) {
  return MAX_CLEANLINESS - clampCleanliness(cleanliness);
}

export function clampCleanliness(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return MAX_CLEANLINESS;
  return Math.max(0, Math.min(MAX_CLEANLINESS, Math.round(n)));
}

export function normalizeStationId(stationId) {
  if (stationId === 'runes') return 'rune';
  if (stationId === 'brew') return 'cauldron';
  return WORKSTATION_IDS.includes(stationId) ? stationId : null;
}

export function createInitialCleanliness() {
  return Object.fromEntries(WORKSTATION_IDS.map((id) => [id, MAX_CLEANLINESS]));
}

export function normalizeCleanliness(raw) {
  const base = createInitialCleanliness();
  if (!raw || typeof raw !== 'object') return base;
  for (const id of WORKSTATION_IDS) {
    if (raw[id] !== undefined) base[id] = clampCleanliness(raw[id]);
  }
  return base;
}

export function getStationCleanliness(cleanliness, stationId) {
  const id = normalizeStationId(stationId);
  if (!id) return MAX_CLEANLINESS;
  return clampCleanliness(cleanliness?.[id] ?? MAX_CLEANLINESS);
}

/** Multiplier applied to craft / cook durations (1 = no penalty). */
export function getCleanlinessSpeedMultiplier(value) {
  const c = clampCleanliness(value);
  if (c >= SPEED_PENALTY_START) return 1;
  const dirtRatio = (SPEED_PENALTY_START - c) / SPEED_PENALTY_START;
  return +(1 + dirtRatio * MAX_SLOWDOWN).toFixed(3);
}

export function isStationTooDirty(value) {
  return clampCleanliness(value) <= 0;
}

/** Visual residue tier used by both the viewport vessel and the floor sprite. */
export function getGrimeTier(value) {
  const c = clampCleanliness(value);
  if (c <= 0) return 'filthy';
  if (c < 40) return 'grimy';
  if (c < 75) return 'smudged';
  return 'clean';
}

export function getGrimeOpacity(value) {
  const c = clampCleanliness(value);
  if (c >= 75) return 0;
  return +Math.min(0.9, ((75 - c) / 75) * 0.9).toFixed(2);
}

export function getCraftGrime(batchCount = 1) {
  const extra = Math.max(0, Math.floor(Number(batchCount) || 1) - 1);
  return Math.min(GRIME_PER_CRAFT_CAP, GRIME_PER_CRAFT + extra * GRIME_PER_EXTRA_BATCH);
}

export function adjustCleanliness(cleanliness, stationId, delta) {
  const id = normalizeStationId(stationId);
  const base = normalizeCleanliness(cleanliness);
  if (!id) return base;
  return { ...base, [id]: clampCleanliness(base[id] + delta) };
}

export function getCleanlinessTone(value) {
  const tier = getGrimeTier(value);
  if (tier === 'clean') return '#6E9464';
  if (tier === 'smudged') return '#D9A441';
  if (tier === 'grimy') return '#C86D51';
  return '#A3453A';
}
