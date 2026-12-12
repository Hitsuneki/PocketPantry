-- Migration 006: Add persistent onboarding tutorial state to users.
-- DEFAULT 1 on tutorial_completed ensures pre-existing accounts never see the tutorial.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS tutorial_completed TINYINT(1) NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS tutorial_skipped TINYINT(1) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS tutorial_step VARCHAR(64) NOT NULL DEFAULT 'welcome_macro';
