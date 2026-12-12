-- Migration 002: Add stove appliance enum value and expanded player_unlocks types
ALTER TABLE appliances
  MODIFY COLUMN appliance_type ENUM('oven', 'stove', 'coffee_machine', 'microwave') NOT NULL;

ALTER TABLE player_unlocks
  MODIFY COLUMN unlock_type ENUM('recipe', 'rune', 'apothecary_combo', 'first_discovery', 'rune_altar') NOT NULL;
