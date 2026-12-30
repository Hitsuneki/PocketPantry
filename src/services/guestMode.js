import { isSupabaseConfigured } from './supabaseClient';

// Guest / demo mode: play the full game with progress saved only in this
// browser (localStorage), no account and no Supabase required. This keeps
// the game playable when Supabase env vars are missing (e.g. a fresh
// deployment) and lets visitors try the café before signing up.
export const GUEST_FLAG_KEY = 'pocket_pantry_guest_mode';
export const GUEST_TUTORIAL_KEY = 'pocket_pantry_guest_tutorial';

export function isGuestFlagSet() {
  try {
    return window.localStorage.getItem(GUEST_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

// Guest mode is active when the player chose it, or when there is no
// Supabase backend configured at all (sign-in would be impossible).
export function isGuestMode() {
  return isGuestFlagSet() || !isSupabaseConfigured;
}

export function enableGuestMode() {
  try {
    window.localStorage.setItem(GUEST_FLAG_KEY, '1');
  } catch {
    // Storage unavailable; guest session still works in-memory.
  }
}

export function disableGuestMode() {
  try {
    window.localStorage.removeItem(GUEST_FLAG_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function loadGuestTutorial() {
  try {
    const raw = window.localStorage.getItem(GUEST_TUTORIAL_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Fall through to a fresh tutorial.
  }
  return {
    tutorial_completed: false,
    tutorial_skipped: false,
    tutorial_step: 'welcome_macro',
  };
}

export function saveGuestTutorial(tutorial) {
  try {
    window.localStorage.setItem(GUEST_TUTORIAL_KEY, JSON.stringify(tutorial));
  } catch {
    // Ignore storage errors.
  }
}
