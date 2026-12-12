-- Migration 004: Add entrance_pos, exit_pos to player_profiles and cafe_stains table
ALTER TABLE player_profiles
    ADD COLUMN IF NOT EXISTS entrance_pos JSON DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS exit_pos JSON DEFAULT NULL;

CREATE TABLE IF NOT EXISTS cafe_stains (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT(10) UNSIGNED NOT NULL,
    stain_key VARCHAR(64) NOT NULL,
    row_idx TINYINT UNSIGNED NOT NULL,
    col_idx TINYINT UNSIGNED NOT NULL,
    stain_variant TINYINT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_user_stain_key (user_id, stain_key),
    CONSTRAINT fk_cafe_stains_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
