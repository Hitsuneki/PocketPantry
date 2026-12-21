import { requireSupabase, supabaseAnonKey, supabaseUrl } from './supabaseClient';
import {
  validateCafeName,
  validateEmail,
  validatePassword,
  validateUsername,
} from '../utils/validation';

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
  const client = requireSupabase();
  const { data, error } = await client.rpc('buy_theme', { p_theme_id: themeId });
  return unwrapRpc(data, error, 'Unable to buy this theme.');
}

export async function claimBoardBonusRpc(setId) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('claim_board_bonus', { p_set_id: setId });
  return unwrapRpc(data, error, 'Unable to claim board bonus.');
}

export async function updateTutorialRpc(action, step = null) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('update_tutorial', {
    p_action: action,
    p_step: step,
  });
  return unwrapRpc(data, error, 'Unable to update tutorial progress.');
}

export async function devSetGoldRpc(gold) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('dev_set_gold', { p_gold: gold });
  return unwrapRpc(data, error, 'Unable to update gold.');
}

export async function devCheatRpc(action, amount = 1) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('dev_cheat', {
    p_action: action,
    p_amount: amount,
  });
  return unwrapRpc(data, error, 'Unable to apply developer action.');
}

export async function deleteMyAccountRpc() {
  const client = requireSupabase();
  const { data, error } = await client.rpc('delete_my_account');
  unwrapRpc(data, error, 'Unable to delete account.');
  await client.auth.signOut().catch(() => {});
  return { deleted: true };
}
