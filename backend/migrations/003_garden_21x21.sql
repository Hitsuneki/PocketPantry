-- Migration 003: Sparse 21x21 garden_tiles table & player_profiles garden columns
CREATE TABLE IF NOT EXISTS garden_tiles (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT(10) UNSIGNED NOT NULL,
    row_idx TINYINT UNSIGNED NOT NULL,
    col_idx TINYINT UNSIGNED NOT NULL,
    soil_state ENUM('grassland', 'pebbly_soil', 'raw_soil', 'tilled_soil', 'planted') NOT NULL DEFAULT 'grassland',
    grass_variant TINYINT UNSIGNED NOT NULL DEFAULT 0,
    seed_id VARCHAR(64) DEFAULT NULL,
    is_watered TINYINT(1) NOT NULL DEFAULT 0,
    fertilizer_type VARCHAR(32) DEFAULT NULL,
    planted_at DATETIME DEFAULT NULL,
    harvest_at DATETIME DEFAULT NULL,
    untended_since DATETIME DEFAULT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_user_tile (user_id, row_idx, col_idx),
    CONSTRAINT fk_garden_tiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE player_profiles
    ADD COLUMN IF NOT EXISTS compost_points INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS garden_tool_tiers JSON DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS active_totem_rune VARCHAR(64) DEFAULT NULL;
