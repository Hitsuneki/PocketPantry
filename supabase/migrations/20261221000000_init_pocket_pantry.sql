-- Pocket Pantry: Complete Supabase PostgreSQL Schema, Row Level Security (RLS),
-- Auth Bootstrap Trigger, and Atomic Economy/Progression RPCs.

-- ============================================================================
-- 1. TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  cafe_name text NOT NULL DEFAULT 'Pocket Pantry',
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_dev boolean NOT NULL DEFAULT false,
  dev_unlocks_active boolean NOT NULL DEFAULT false,
  level integer NOT NULL DEFAULT 1 CHECK (level >= 1 AND level <= 100000),
  xp integer NOT NULL DEFAULT 20 CHECK (xp >= 0 AND xp <= 1000000000),
  gold integer NOT NULL DEFAULT 320 CHECK (gold >= 0 AND gold <= 1000000000),
  platinum_coins integer NOT NULL DEFAULT 0 CHECK (platinum_coins >= 0),
  reputation integer NOT NULL DEFAULT 15 CHECK (reputation >= 0 AND reputation <= 1000000000),
  cleanliness integer NOT NULL DEFAULT 100 CHECK (cleanliness >= 0 AND cleanliness <= 100),
  active_pet_id text,
  tutorial_completed boolean NOT NULL DEFAULT false,
  tutorial_skipped boolean NOT NULL DEFAULT false,
  tutorial_step text NOT NULL DEFAULT 'welcome_macro',
  tutorial_bonus_claimed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.player_game_saves (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  state_json jsonb NOT NULL,
  schema_version integer NOT NULL DEFAULT 1,
  save_version bigint NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_unlocked_themes (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  theme_id text NOT NULL,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, theme_id)
);

CREATE TABLE IF NOT EXISTS public.user_progression_discoveries (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  discovery_id text NOT NULL,
  discovered_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, discovery_id)
);

CREATE TABLE IF NOT EXISTS public.user_task_board_bonuses (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  set_id text NOT NULL CHECK (set_id IN ('daily', 'missions', 'rewards', 'rank')),
  claimed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, set_id)
);

-- ============================================================================
-- 2. UPDATED_AT TRIGGER
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_player_game_saves_updated_at ON public.player_game_saves;
CREATE TRIGGER trg_player_game_saves_updated_at
  BEFORE UPDATE ON public.player_game_saves
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_game_saves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_unlocked_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progression_discoveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_task_board_bonuses ENABLE ROW LEVEL SECURITY;

-- profiles: users can only read their own profile.
-- All writes go through audited SECURITY DEFINER RPCs so privileged fields
-- (role, is_dev, dev_unlocks_active, platinum_coins, tutorial_bonus_claimed)
-- cannot be forged directly from the browser.
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

-- player_game_saves: users can only read and manage their own save row.
DROP POLICY IF EXISTS "saves_select_own" ON public.player_game_saves;
CREATE POLICY "saves_select_own"
  ON public.player_game_saves
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "saves_insert_own" ON public.player_game_saves;
CREATE POLICY "saves_insert_own"
  ON public.player_game_saves
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "saves_update_own" ON public.player_game_saves;
CREATE POLICY "saves_update_own"
  ON public.player_game_saves
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "saves_delete_own" ON public.player_game_saves;
CREATE POLICY "saves_delete_own"
  ON public.player_game_saves
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- user_unlocked_themes: read own only; writes via buy_theme / dev_cheat / signup trigger.
DROP POLICY IF EXISTS "themes_select_own" ON public.user_unlocked_themes;
CREATE POLICY "themes_select_own"
  ON public.user_unlocked_themes
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- user_progression_discoveries: read own only; writes via save_game_state.
DROP POLICY IF EXISTS "discoveries_select_own" ON public.user_progression_discoveries;
CREATE POLICY "discoveries_select_own"
  ON public.user_progression_discoveries
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- user_task_board_bonuses: read own only; writes via claim_board_bonus.
DROP POLICY IF EXISTS "board_bonuses_select_own" ON public.user_task_board_bonuses;
CREATE POLICY "board_bonuses_select_own"
  ON public.user_task_board_bonuses
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ============================================================================
-- 4. AUTH SIGNUP BOOTSTRAP TRIGGER
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_raw_username text;
  v_username text;
  v_cafe_name text;
BEGIN
  v_raw_username := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data->>'username', '')), '');
  IF v_raw_username IS NULL THEN
    v_raw_username := split_part(COALESCE(NEW.email, 'baker'), '@', 1);
  END IF;
  v_username := left(regexp_replace(v_raw_username, '[^a-zA-Z0-9_.-]', '_', 'g'), 50);
  IF v_username = '' THEN
    v_username := 'baker_' || left(replace(NEW.id::text, '-', ''), 8);
  END IF;

  -- Ensure uniqueness if another account already has this username.
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = v_username) THEN
    v_username := left(v_username, 41) || '_' || left(replace(NEW.id::text, '-', ''), 8);
  END IF;

  v_cafe_name := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data->>'cafe_name', '')), '');
  IF v_cafe_name IS NULL THEN
    v_cafe_name := 'Pocket Pantry';
  END IF;
  v_cafe_name := left(v_cafe_name, 80);

  INSERT INTO public.profiles (id, username, cafe_name)
  VALUES (NEW.id, v_username, v_cafe_name)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_unlocked_themes (user_id, theme_id)
  VALUES (NEW.id, 'cozy_cartoon')
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 5. ATOMIC GAMEPLAY & ECONOMY RPC FUNCTIONS
-- ============================================================================

-- 5a. Save full game state + idempotent platinum rewards for discoveries & level-ups
CREATE OR REPLACE FUNCTION public.save_game_state(p_state jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_player jsonb;
  v_level integer;
  v_xp integer;
  v_gold integer;
  v_reputation integer;
  v_cleanliness integer;
  v_cafe_name text;
  v_active_pet_id text;
  v_old_level integer;
  v_coin_reward integer := 0;
  v_discovery_key text;
  v_discovery_val jsonb;
  v_inserted integer;
  v_lv integer;
  v_platinum integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF p_state IS NULL OR jsonb_typeof(p_state) <> 'object' THEN
    RAISE EXCEPTION 'Invalid game state.' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_state->'grid') <> 'array' OR jsonb_array_length(p_state->'grid') <> 12 THEN
    RAISE EXCEPTION 'Invalid game grid.' USING ERRCODE = '22023';
  END IF;

  IF octet_length(p_state::text) > 2000000 THEN
    RAISE EXCEPTION 'Game state is too large to save.' USING ERRCODE = '22023';
  END IF;

  v_player := p_state->'player';
  IF v_player IS NULL OR jsonb_typeof(v_player) <> 'object' THEN
    RAISE EXCEPTION 'Invalid player profile.' USING ERRCODE = '22023';
  END IF;

  v_level := LEAST(100000, GREATEST(1, COALESCE((v_player->>'level')::integer, 1)));
  v_xp := LEAST(1000000000, GREATEST(0, COALESCE((v_player->>'xp')::integer, 0)));
  v_gold := LEAST(1000000000, GREATEST(0, COALESCE((v_player->>'gold')::integer, 0)));
  v_reputation := LEAST(1000000000, GREATEST(0, COALESCE((v_player->>'reputation')::integer, 0)));
  v_cafe_name := NULLIF(left(btrim(COALESCE(v_player->>'name', '')), 80), '');
  v_active_pet_id := NULLIF(left(btrim(COALESCE(p_state->>'equippedPetId', '')), 50), '');

  IF p_state ? 'cleanliness' AND (p_state->>'cleanliness') IS NOT NULL THEN
    v_cleanliness := LEAST(100, GREATEST(0, (p_state->>'cleanliness')::integer));
  END IF;

  INSERT INTO public.user_unlocked_themes (user_id, theme_id)
  VALUES (v_uid, 'cozy_cartoon')
  ON CONFLICT DO NOTHING;

  SELECT level INTO v_old_level
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player profile not found.' USING ERRCODE = 'P0002';
  END IF;

  -- Idempotent first-discovery platinum awards (+2 each)
  IF jsonb_typeof(p_state->'firstDiscoveries') = 'object' THEN
    FOR v_discovery_key, v_discovery_val IN
      SELECT key, value FROM jsonb_each(p_state->'firstDiscoveries')
    LOOP
      IF v_discovery_key ~ '^[a-zA-Z0-9_-]{1,128}$'
         AND NOT (
           jsonb_typeof(v_discovery_val) = 'object'
           AND (
             COALESCE((v_discovery_val->>'starter')::boolean, false)
             OR COALESCE((v_discovery_val->>'linkedOutput')::boolean, false)
           )
         )
      THEN
        INSERT INTO public.user_progression_discoveries (user_id, discovery_id)
        VALUES (v_uid, v_discovery_key)
        ON CONFLICT DO NOTHING;

        GET DIAGNOSTICS v_inserted = ROW_COUNT;
        IF v_inserted = 1 THEN
          v_coin_reward := v_coin_reward + 2;
        END IF;
      END IF;
    END LOOP;
  END IF;

  -- Level-up platinum rewards (+10 on milestone levels 5/10/15/20, +5 otherwise)
  IF v_level > GREATEST(1, v_old_level) THEN
    FOR v_lv IN (GREATEST(1, v_old_level) + 1)..v_level LOOP
      IF v_lv IN (5, 10, 15, 20) THEN
        v_coin_reward := v_coin_reward + 10;
      ELSE
        v_coin_reward := v_coin_reward + 5;
      END IF;
    END LOOP;
  END IF;

  INSERT INTO public.player_game_saves (user_id, state_json, save_version)
  VALUES (v_uid, p_state, 1)
  ON CONFLICT (user_id) DO UPDATE
  SET state_json = EXCLUDED.state_json,
      save_version = public.player_game_saves.save_version + 1,
      updated_at = now();

  UPDATE public.profiles
  SET cafe_name = COALESCE(v_cafe_name, cafe_name),
      level = v_level,
      xp = v_xp,
      gold = v_gold,
      reputation = v_reputation,
      active_pet_id = v_active_pet_id,
      cleanliness = COALESCE(v_cleanliness, cleanliness),
      platinum_coins = platinum_coins + v_coin_reward
  WHERE id = v_uid
  RETURNING platinum_coins INTO v_platinum;

  RETURN jsonb_build_object(
    'saved', true,
    'platinum_coins', v_platinum,
    'platinum_awarded', v_coin_reward
  );
END;
$$;

-- 5b. Atomic theme purchase
CREATE OR REPLACE FUNCTION public.buy_theme(p_theme_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req_level integer;
  v_cost_gold integer;
  v_cost_plat integer;
  v_profile public.profiles%ROWTYPE;
  v_unlocked text[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  CASE p_theme_id
    WHEN 'pastel'    THEN v_req_level := 3;  v_cost_gold := 400;  v_cost_plat := 4;
    WHEN 'oriental'  THEN v_req_level := 5;  v_cost_gold := 700;  v_cost_plat := 7;
    WHEN 'japanese'  THEN v_req_level := 8;  v_cost_gold := 1100; v_cost_plat := 10;
    WHEN 'medieval'  THEN v_req_level := 12; v_cost_gold := 1600; v_cost_plat := 14;
    WHEN 'fantasy'   THEN v_req_level := 16; v_cost_gold := 2200; v_cost_plat := 18;
    WHEN 'whimsical' THEN v_req_level := 20; v_cost_gold := 3000; v_cost_plat := 24;
    WHEN 'celestial' THEN v_req_level := 25; v_cost_gold := 4200; v_cost_plat := 32;
    ELSE
      RAISE EXCEPTION 'That theme is not available.' USING ERRCODE = '22023';
  END CASE;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player profile not found.' USING ERRCODE = 'P0002';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_unlocked_themes
    WHERE user_id = v_uid AND theme_id = p_theme_id
  ) THEN
    RAISE EXCEPTION 'You already own this theme.' USING ERRCODE = '23505';
  END IF;

  IF v_profile.level < v_req_level
     AND NOT (v_profile.role = 'admin' OR (v_profile.is_dev AND v_profile.dev_unlocks_active))
  THEN
    RAISE EXCEPTION 'Reach level % to unlock this theme.', v_req_level USING ERRCODE = '42501';
  END IF;

  IF v_profile.gold < v_cost_gold OR v_profile.platinum_coins < v_cost_plat THEN
    RAISE EXCEPTION 'You do not have enough coins for this theme.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.profiles
  SET gold = gold - v_cost_gold,
      platinum_coins = platinum_coins - v_cost_plat
  WHERE id = v_uid
  RETURNING * INTO v_profile;

  INSERT INTO public.user_unlocked_themes (user_id, theme_id)
  VALUES (v_uid, p_theme_id);

  SELECT COALESCE(array_agg(theme_id ORDER BY theme_id), ARRAY[]::text[])
  INTO v_unlocked
  FROM public.user_unlocked_themes
  WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'gold', v_profile.gold,
    'platinum_coins', v_profile.platinum_coins,
    'unlocked_themes', to_jsonb(v_unlocked)
  );
END;
$$;

-- 5c. Atomic notice-board set bonus claim (+250 Gold, +5 Platinum)
CREATE OR REPLACE FUNCTION public.claim_board_bonus(p_set_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_inserted integer;
  v_gold integer;
  v_platinum integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF p_set_id NOT IN ('daily', 'missions', 'rewards', 'rank') THEN
    RAISE EXCEPTION 'Invalid notice-board set.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.user_task_board_bonuses (user_id, set_id)
  VALUES (v_uid, p_set_id)
  ON CONFLICT DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted <> 1 THEN
    RAISE EXCEPTION 'This notice-board bonus has already been claimed.' USING ERRCODE = '23505';
  END IF;

  UPDATE public.profiles
  SET gold = gold + 250,
      platinum_coins = platinum_coins + 5
  WHERE id = v_uid
  RETURNING gold, platinum_coins INTO v_gold, v_platinum;

  RETURN jsonb_build_object(
    'gold', v_gold,
    'platinum_coins', v_platinum
  );
END;
$$;

-- 5d. Tutorial progress + one-time 150G starter bonus
CREATE OR REPLACE FUNCTION public.update_tutorial(p_action text, p_step text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_bonus_awarded boolean := false;
  v_valid_steps text[] := ARRAY[
    'welcome_macro', 'hud_overview', 'nav_garden', 'garden_plant_water',
    'garden_harvest', 'open_index', 'nav_bake', 'bake_craft', 'visit_cook',
    'nav_cauldron', 'visit_runes', 'nav_cafe', 'cafe_counter_appliances',
    'cafe_customize', 'pantry_mail_finish', 'done', 'skipped'
  ];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF p_action NOT IN ('advance', 'skip_step', 'complete', 'skip_all', 'restart') THEN
    RAISE EXCEPTION 'Invalid tutorial action.' USING ERRCODE = '22023';
  END IF;

  IF p_action IN ('advance', 'skip_step') AND (p_step IS NULL OR NOT (p_step = ANY(v_valid_steps))) THEN
    RAISE EXCEPTION 'Invalid tutorial step.' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User account not found.' USING ERRCODE = 'P0002';
  END IF;

  IF p_action = 'restart' THEN
    UPDATE public.profiles
    SET tutorial_completed = false,
        tutorial_skipped = false,
        tutorial_step = 'welcome_macro'
    WHERE id = v_uid
    RETURNING * INTO v_profile;

  ELSIF p_action IN ('advance', 'skip_step') THEN
    IF NOT v_profile.tutorial_completed THEN
      UPDATE public.profiles
      SET tutorial_step = p_step
      WHERE id = v_uid AND tutorial_completed = false
      RETURNING * INTO v_profile;
    END IF;

  ELSIF p_action = 'complete' THEN
    IF NOT v_profile.tutorial_completed THEN
      v_bonus_awarded := NOT v_profile.tutorial_bonus_claimed;
      UPDATE public.profiles
      SET tutorial_completed = true,
          tutorial_skipped = false,
          tutorial_step = 'done',
          tutorial_bonus_claimed = true,
          gold = gold + CASE WHEN NOT v_profile.tutorial_bonus_claimed THEN 150 ELSE 0 END
      WHERE id = v_uid AND tutorial_completed = false
      RETURNING * INTO v_profile;
    END IF;

  ELSIF p_action = 'skip_all' THEN
    IF NOT v_profile.tutorial_completed THEN
      v_bonus_awarded := NOT v_profile.tutorial_bonus_claimed;
      UPDATE public.profiles
      SET tutorial_completed = true,
          tutorial_skipped = true,
          tutorial_step = 'skipped',
          tutorial_bonus_claimed = true,
          gold = gold + CASE WHEN NOT v_profile.tutorial_bonus_claimed THEN 150 ELSE 0 END
      WHERE id = v_uid AND tutorial_completed = false
      RETURNING * INTO v_profile;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'tutorial_completed', v_profile.tutorial_completed,
    'tutorial_skipped', v_profile.tutorial_skipped,
    'tutorial_step', v_profile.tutorial_step,
    'gold', v_profile.gold,
    'bonus_awarded', v_bonus_awarded,
    'bonus_gold', CASE WHEN v_bonus_awarded THEN 150 ELSE 0 END
  );
END;
$$;

-- 5e. Developer/Admin: set gold
CREATE OR REPLACE FUNCTION public.dev_set_gold(p_gold integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF p_gold IS NULL OR p_gold < 0 OR p_gold > 1000000000 THEN
    RAISE EXCEPTION 'Gold must be a whole number between 0 and 1,000,000,000.' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF NOT FOUND OR NOT (v_profile.role = 'admin' OR v_profile.is_dev) THEN
    RAISE EXCEPTION 'Forbidden: admin or developer access required.' USING ERRCODE = '42501';
  END IF;

  UPDATE public.profiles
  SET gold = p_gold
  WHERE id = v_uid;

  UPDATE public.player_game_saves
  SET state_json = jsonb_set(state_json, '{player,gold}', to_jsonb(p_gold), true)
  WHERE user_id = v_uid AND jsonb_typeof(state_json->'player') = 'object';

  RETURN jsonb_build_object('gold', p_gold);
END;
$$;

-- 5f. Developer/Admin: cheat actions
CREATE OR REPLACE FUNCTION public.dev_cheat(p_action text, p_amount integer DEFAULT 1)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_amount integer := LEAST(100000000, GREATEST(1, COALESCE(p_amount, 1)));
  v_next_level integer;
  v_reward integer := 0;
  v_lv integer;
  v_theme text;
  v_unlocked text[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF p_action NOT IN ('add_gold', 'add_platinum', 'add_level', 'unlock_all_themes', 'unlock_all_appliances', 'instant_grow') THEN
    RAISE EXCEPTION 'Unknown developer action.' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF NOT FOUND OR NOT (v_profile.role = 'admin' OR v_profile.is_dev) THEN
    RAISE EXCEPTION 'Admin or developer access required.' USING ERRCODE = '42501';
  END IF;

  IF p_action = 'add_gold' THEN
    UPDATE public.profiles
    SET gold = LEAST(1000000000, gold + v_amount)
    WHERE id = v_uid
    RETURNING * INTO v_profile;

  ELSIF p_action = 'add_platinum' THEN
    UPDATE public.profiles
    SET platinum_coins = platinum_coins + v_amount
    WHERE id = v_uid
    RETURNING * INTO v_profile;

  ELSIF p_action = 'add_level' THEN
    v_next_level := LEAST(100, v_profile.level + LEAST(v_amount, 100));
    IF v_next_level > v_profile.level THEN
      FOR v_lv IN (v_profile.level + 1)..v_next_level LOOP
        IF v_lv IN (5, 10, 15, 20) THEN
          v_reward := v_reward + 10;
        ELSE
          v_reward := v_reward + 5;
        END IF;
      END LOOP;
    END IF;
    UPDATE public.profiles
    SET level = v_next_level,
        xp = 0,
        platinum_coins = platinum_coins + v_reward
    WHERE id = v_uid
    RETURNING * INTO v_profile;

  ELSIF p_action = 'unlock_all_themes' THEN
    FOREACH v_theme IN ARRAY ARRAY['cozy_cartoon','pastel','oriental','japanese','medieval','fantasy','whimsical','celestial'] LOOP
      INSERT INTO public.user_unlocked_themes (user_id, theme_id)
      VALUES (v_uid, v_theme)
      ON CONFLICT DO NOTHING;
    END LOOP;

  ELSIF p_action = 'unlock_all_appliances' THEN
    UPDATE public.profiles
    SET dev_unlocks_active = true
    WHERE id = v_uid
    RETURNING * INTO v_profile;
  END IF;

  SELECT COALESCE(array_agg(theme_id ORDER BY theme_id), ARRAY[]::text[])
  INTO v_unlocked
  FROM public.user_unlocked_themes
  WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'level', v_profile.level,
    'gold', v_profile.gold,
    'platinum_coins', v_profile.platinum_coins,
    'dev_unlocks_active', CASE WHEN (v_profile.role = 'admin' OR v_profile.dev_unlocks_active) THEN 1 ELSE 0 END,
    'unlocked_themes', to_jsonb(v_unlocked)
  );
END;
$$;

-- 5g. Self-service account deletion (blocked for admin accounts)
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT role INTO v_role
  FROM public.profiles
  WHERE id = v_uid;

  IF v_role = 'admin' THEN
    RAISE EXCEPTION 'Admin accounts cannot be deleted from settings.' USING ERRCODE = '42501';
  END IF;

  DELETE FROM auth.users WHERE id = v_uid;

  RETURN jsonb_build_object('deleted', true);
END;
$$;

-- ============================================================================
-- 6. FUNCTION PERMISSIONS
-- ============================================================================

REVOKE ALL ON FUNCTION public.save_game_state(jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.buy_theme(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.claim_board_bonus(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_tutorial(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.dev_set_gold(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.dev_cheat(text, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.save_game_state(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.buy_theme(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_board_bonus(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_tutorial(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dev_set_gold(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dev_cheat(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
