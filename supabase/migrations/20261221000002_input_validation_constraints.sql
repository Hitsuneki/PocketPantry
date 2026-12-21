-- Enforce strict input validation constraints at the database level.

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_username_format_check,
  ADD CONSTRAINT profiles_username_format_check
    CHECK (username ~ '^[a-zA-Z0-9_.-]{3,50}$');

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_cafe_name_safe_check,
  ADD CONSTRAINT profiles_cafe_name_safe_check
    CHECK (
      char_length(btrim(cafe_name)) BETWEEN 1 AND 80
      AND cafe_name !~ '[<>]'
    );
