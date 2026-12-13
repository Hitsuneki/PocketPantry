-- Migration 009: Sync developer flags for admin accounts
-- Admins automatically receive dev access and dev_unlocks_active in application code;
-- this keeps existing database rows consistent with the role column.
UPDATE users
SET is_dev = 1, dev_unlocks_active = 1
WHERE role = 'admin';
