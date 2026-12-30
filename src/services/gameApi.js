import { requireSupabase, supabaseAnonKey, supabaseUrl } from './supabaseClient';
import { disableGuestMode, isGuestMode, loadGuestTutorial, saveGuestTutorial } from './guestMode';
import {
  validateCafeName,
  validateEmail,
  validatePassword,
  validateUsername,
} from '../utils/validation';


// --- Guest / demo mode -------------------------------------------------
// When guest mode is active (chosen by the player, or Supabase is not
// configured) the RPCs below run locally against the localStorage save
// instead of the server, mirroring the SQL rules in supabase/migrations.
const LOCAL_SAVE_KEY = 'pocket_pantry_milestone1_v1';
const THEME_RULES = {
  pastel: { level: 3, gold: 400, platinum: 4 },
  oriental: { level: 5, gold: 700, platinum: 7 },
  japanese: { level: 8, gold: 1100, platinum: 10 },
  medieval: { level: 12, gold: 1600, platinum: 14 },
  fantasy: { level: 16, gold: 2200, platinum: 18 },
  whimsical: { level: 20, gold: 3000, platinum: 24 },
  celestial: { level: 25, gold: 4200, platinum: 32 },
};

function loadLocalSave() {
  try {
    return JSON.parse(window.localStorage.getItem(LOCAL_SAVE_KEY)) || {};
  } catch {
    return {};
  }
}

function localWallet() {
  const player = loadLocalSave().player || {};
  return {
    gold: Number(player.gold) || 0,
    platinum_coins: Number(player.platinumCoins) || 0,
    level: Number(player.level) || 1,
  };
}

function unwrapRpc(data, error, fallbackMessage) {
  if (error) {
    throw new Error(error.message || fallbackMessage);
  }
  return data;
}

export async function signInWithEmail({ email, password }) {
  const emailCheck = validateEmail(email);
  if (!emailCheck.valid) throw new Error(emailCheck.error);
  const passwordCheck = validatePassword(password, { isSignup: false });
  if (!passwordCheck.valid) throw new Error(passwordCheck.error);

  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({
    email: emailCheck.value,
    password: passwordCheck.value,
  });
  if (error) {
    throw new Error(error.message || 'Invalid email or password.');
  }
  return data;
}

export async function signUpAccount({ email, password, username, cafeName }) {
  const emailCheck = validateEmail(email);
  if (!emailCheck.valid) throw new Error(emailCheck.error);
  const userCheck = validateUsername(username);
  if (!userCheck.valid) throw new Error(userCheck.error);
  const cafeCheck = validateCafeName(cafeName);
  if (!cafeCheck.valid) throw new Error(cafeCheck.error);
  const passwordCheck = validatePassword(password, { isSignup: true });
  if (!passwordCheck.valid) throw new Error(passwordCheck.error);

  const client = requireSupabase();
  const { data, error } = await client.auth.signUp({
    email: emailCheck.value,
    password: passwordCheck.value,
    options: {
      data: {
        username: userCheck.value,
        cafe_name: cafeCheck.value,
      },
    },
  });
  if (error) {
    throw new Error(error.message || 'Unable to create café account.');
  }
  return {
    user: data.user,
    session: data.session,
    needsEmailConfirmation: !data.session,
  };
}

export async function signOutAccount() {
  if (isGuestMode()) {
    disableGuestMode();
    return;
  }
  const client = requireSupabase();
  const { error } = await client.auth.signOut();
  if (error) {
    throw new Error(error.message || 'Could not log out.');
  }
}

export async function getCurrentSessionUser() {
  const client = requireSupabase();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) {
    throw new Error(sessionError.message || 'Unable to verify session.');
  }
  const session = sessionData?.session;
  if (!session?.user) {
    return null;
  }

  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select(
      'id, username, cafe_name, role, is_dev, dev_unlocks_active, tutorial_completed, tutorial_skipped, tutorial_step'
    )
    .eq('id', session.user.id)
    .single();

  if (profileError || !profile) {
    throw new Error(profileError?.message || 'Player profile not found.');
  }

  const isAdmin = profile.role === 'admin';
  const isDev = isAdmin || Boolean(profile.is_dev);
  return {
    id: profile.id,
    email: session.user.email || '',
    username: profile.username,
    cafeName: profile.cafe_name,
    role: profile.role,
    isAdmin,
    is_dev: isDev ? 1 : 0,
    dev_unlocks_active: isAdmin || (isDev && Boolean(profile.dev_unlocks_active)) ? 1 : 0,
    tutorial_completed: Boolean(profile.tutorial_completed),
    tutorial_skipped: Boolean(profile.tutorial_skipped),
    tutorial_step: profile.tutorial_step || 'welcome_macro',
  };
}

export async function loadGameData(userId) {
  const client = requireSupabase();
  const [profileRes, saveRes, themesRes, bonusesRes] = await Promise.all([
    client.from('profiles').select('*').eq('id', userId).single(),
    client
      .from('player_game_saves')
      .select('state_json, schema_version, save_version, updated_at')
      .eq('user_id', userId)
      .maybeSingle(),
    client.from('user_unlocked_themes').select('theme_id').eq('user_id', userId),
    client.from('user_task_board_bonuses').select('set_id').eq('user_id', userId),
  ]);

  if (profileRes.error || !profileRes.data) {
    throw new Error(profileRes.error?.message || 'Unable to load café profile.');
  }
  if (saveRes.error) {
    throw new Error(saveRes.error.message || 'Unable to load café save.');
  }
  if (themesRes.error) {
    throw new Error(themesRes.error.message || 'Unable to load unlocked themes.');
  }
  if (bonusesRes.error) {
    throw new Error(bonusesRes.error.message || 'Unable to load notice-board bonuses.');
  }

  const profile = profileRes.data;
  const unlockedThemes = (themesRes.data || []).map((row) => row.theme_id);

  return {
    profile,
    stateSnapshot: saveRes.data?.state_json || null,
    unlockedThemes: unlockedThemes.length > 0 ? unlockedThemes : ['cozy_cartoon'],
    taskBoardBonuses: (bonusesRes.data || []).map((row) => row.set_id),
    tutorial: {
      tutorial_completed: Boolean(profile.tutorial_completed),
      tutorial_skipped: Boolean(profile.tutorial_skipped),
      tutorial_step: profile.tutorial_step || 'welcome_macro',
    },
  };
}

export async function saveGameStateRpc(state, { keepalive = false } = {}) {
  if (isGuestMode()) {
    // GameContext already persists guest progress to localStorage.
    return { guest: true, platinum_coins: Number(state?.player?.platinumCoins) || 0 };
  }
  const client = requireSupabase();
  if (keepalive) {
    const { data: sessionData } = await client.auth.getSession();
    const accessToken = sessionData?.session?.access_token;
    if (!accessToken) {
      throw new Error('Authentication required.');
    }
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/save_game_state`, {
      method: 'POST',
      keepalive: true,
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_state: state }),
    });
    if (!response.ok) {
      throw new Error('Could not save game state before leaving.');
    }
    return response.json();
  }

  const { data, error } = await client.rpc('save_game_state', { p_state: state });
  return unwrapRpc(data, error, 'Unable to save game state.');
}

export async function buyThemeRpc(themeId) {
  if (isGuestMode()) {
    const rule = THEME_RULES[themeId];
    if (!rule) throw new Error('That theme is not available.');
    const save = loadLocalSave();
    const unlocked = save.unlockedThemes || ['cozy_cartoon'];
    if (unlocked.includes(themeId)) throw new Error('You already own this theme.');
    const wallet = localWallet();
    if (wallet.level < rule.level) {
      throw new Error(`Reach level ${rule.level} to unlock this theme.`);
    }
    if (wallet.gold < rule.gold || wallet.platinum_coins < rule.platinum) {
      throw new Error('You do not have enough coins for this theme.');
    }
    return {
      gold: wallet.gold - rule.gold,
      platinum_coins: wallet.platinum_coins - rule.platinum,
      unlocked_themes: [...unlocked, themeId],
    };
  }
  const client = requireSupabase();
  const { data, error } = await client.rpc('buy_theme', { p_theme_id: themeId });
  return unwrapRpc(data, error, 'Unable to buy this theme.');
}

export async function claimBoardBonusRpc(setId) {
  if (isGuestMode()) {
    if ((loadLocalSave().taskBoardBonuses || []).includes(setId)) {
      throw new Error('This notice-board bonus has already been claimed.');
    }
    const wallet = localWallet();
    return { gold: wallet.gold + 250, platinum_coins: wallet.platinum_coins + 5 };
  }
  const client = requireSupabase();
  const { data, error } = await client.rpc('claim_board_bonus', { p_set_id: setId });
  return unwrapRpc(data, error, 'Unable to claim board bonus.');
}

export async function updateTutorialRpc(action, step = null) {
  if (isGuestMode()) {
    const tutorial = loadGuestTutorial();
    if (action === 'restart') {
      saveGuestTutorial({ tutorial_completed: false, tutorial_skipped: false, tutorial_step: 'welcome_macro' });
      return { guest: true };
    }
    if (action === 'complete' || action === 'skip_all') {
      const firstCompletion = !tutorial.tutorial_completed;
      saveGuestTutorial({
        tutorial_completed: true,
        tutorial_skipped: action === 'skip_all',
        tutorial_step: step || tutorial.tutorial_step,
      });
      return firstCompletion
        ? { guest: true, bonus_awarded: true, bonus_gold: 150, gold: localWallet().gold + 150 }
        : { guest: true };
    }
    saveGuestTutorial({ ...tutorial, tutorial_step: step || tutorial.tutorial_step });
    return { guest: true };
  }
  const client = requireSupabase();
  const { data, error } = await client.rpc('update_tutorial', {
    p_action: action,
    p_step: step,
  });
  return unwrapRpc(data, error, 'Unable to update tutorial progress.');
}

export async function devSetGoldRpc(gold) {
  if (isGuestMode()) return { guest: true };
  const client = requireSupabase();
  const { data, error } = await client.rpc('dev_set_gold', { p_gold: gold });
  return unwrapRpc(data, error, 'Unable to update gold.');
}

export async function devCheatRpc(action, amount = 1) {
  if (isGuestMode()) return { guest: true };
  const client = requireSupabase();
  const { data, error } = await client.rpc('dev_cheat', {
    p_action: action,
    p_amount: amount,
  });
  return unwrapRpc(data, error, 'Unable to apply developer action.');
}

export async function deleteMyAccountRpc() {
  if (isGuestMode()) {
    // Guest "delete" just wipes the local save on this device.
    try {
      window.localStorage.removeItem(LOCAL_SAVE_KEY);
      window.localStorage.removeItem('pocket_pantry_guest_tutorial');
    } catch { /* ignore */ }
    disableGuestMode();
    return { deleted: true, guest: true };
  }
  const client = requireSupabase();
  const { data, error } = await client.rpc('delete_my_account');
  unwrapRpc(data, error, 'Unable to delete account.');
  await client.auth.signOut().catch(() => {});
  return { deleted: true };
}
