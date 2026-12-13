-- Migration 005: Add server-side role column to users ('user' default, 'admin' for dev/demo privileges)
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS role ENUM('user', 'admin') NOT NULL DEFAULT 'user' AFTER password_hash;

UPDATE users
SET role = 'admin'
WHERE username = 'baker_pip';
