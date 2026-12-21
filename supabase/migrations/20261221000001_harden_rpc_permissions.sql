-- Harden function search_path and revoke anon execute grants on RPCs and trigger functions.

ALTER FUNCTION public.set_updated_at() SET search_path = public;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.save_game_state(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.buy_theme(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.claim_board_bonus(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_tutorial(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.dev_set_gold(integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.dev_cheat(text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.save_game_state(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.buy_theme(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_board_bonus(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_tutorial(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dev_set_gold(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dev_cheat(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
