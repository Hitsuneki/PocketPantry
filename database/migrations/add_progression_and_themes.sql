ALTER TABLE users
  ADD COLUMN platinum_coins INT NOT NULL DEFAULT 0,
  ADD COLUMN is_dev TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN dev_unlocks_active TINYINT(1) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS user_unlocked_themes (
  user_id INT UNSIGNED NOT NULL,
  theme_id VARCHAR(64) NOT NULL,
  unlocked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, theme_id),
  CONSTRAINT fk_user_unlocked_themes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_progression_discoveries (
  user_id INT UNSIGNED NOT NULL,
  discovery_id VARCHAR(128) NOT NULL,
  discovered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, discovery_id),
  CONSTRAINT fk_user_progression_discoveries_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

INSERT IGNORE INTO user_unlocked_themes (user_id, theme_id)
SELECT id, 'cozy_cartoon' FROM users;

CREATE TABLE IF NOT EXISTS user_task_board_bonuses (
  user_id INT UNSIGNED NOT NULL,
  set_id VARCHAR(32) NOT NULL,
  claimed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, set_id),
  CONSTRAINT fk_user_task_board_bonuses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
