-- Migration 007: Track one-time tutorial welcome bonus separately from completion
-- so restarting the tutorial from Settings can never grant duplicate Gold.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS tutorial_bonus_claimed TINYINT(1) NOT NULL DEFAULT 1;
