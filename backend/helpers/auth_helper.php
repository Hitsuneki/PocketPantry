<?php
declare(strict_types=1);

/**
 * Resolve a user's authoritative role from the `users` table ('admin' | 'user').
 * Defaults safely to 'user' if the role column has not been migrated yet.
 */
function getUserRole(PDO $pdo, int $userId): string {
    try {
        $stmt = $pdo->prepare('SELECT role FROM users WHERE id = :id LIMIT 1');
        $stmt->execute(['id' => $userId]);
        $role = $stmt->fetchColumn();
        return $role === 'admin' ? 'admin' : 'user';
    } catch (Throwable) {
        return 'user';
    }
}

function isAdminUser(PDO $pdo, int $userId): bool {
    return getUserRole($pdo, $userId) === 'admin';
}

/**
 * Resolve a user's authoritative role and developer access flags from `users`.
 * Admins (`role = 'admin'`) automatically receive dev tools access (`is_dev`)
 * and `dev_unlocks_active` without requiring manual flag updates in the database.
 */
function getUserAccessFlags(PDO $pdo, int $userId, bool $forUpdate = false): array {
    $lockClause = $forUpdate ? ' FOR UPDATE' : '';
    try {
        $stmt = $pdo->prepare(
            "SELECT role, is_dev, dev_unlocks_active FROM users WHERE id = :id LIMIT 1{$lockClause}"
        );
        $stmt->execute(['id' => $userId]);
        $row = $stmt->fetch();
        if (!$row) {
            return [
                'role' => 'user',
                'is_admin' => false,
                'is_dev' => false,
                'dev_unlocks_active' => false,
            ];
        }
        $role = ($row['role'] ?? 'user') === 'admin' ? 'admin' : 'user';
        $isAdmin = $role === 'admin';
        $isDev = $isAdmin || (int)($row['is_dev'] ?? 0) === 1;
        $devUnlocksActive = $isAdmin || ($isDev && (int)($row['dev_unlocks_active'] ?? 0) === 1);
        return [
            'role' => $role,
            'is_admin' => $isAdmin,
            'is_dev' => $isDev,
            'dev_unlocks_active' => $devUnlocksActive,
        ];
    } catch (Throwable) {
        // Fallback if is_dev / dev_unlocks_active columns have not been migrated yet.
        $role = getUserRole($pdo, $userId);
        $isAdmin = $role === 'admin';
        return [
            'role' => $role,
            'is_admin' => $isAdmin,
            'is_dev' => $isAdmin,
            'dev_unlocks_active' => $isAdmin,
        ];
    }
}

function hasDevAccess(PDO $pdo, int $userId, bool $forUpdate = false): bool {
    return getUserAccessFlags($pdo, $userId, $forUpdate)['is_dev'];
}

function hasDevUnlocksActive(PDO $pdo, int $userId, bool $forUpdate = false): bool {
    return getUserAccessFlags($pdo, $userId, $forUpdate)['dev_unlocks_active'];
}

/**
 * Fetch a user's persistent onboarding tutorial state from `users`.
 * Defaults safely to completed=true if the tutorial columns are not migrated yet.
 */
function getUserTutorialState(PDO $pdo, int $userId): array {
    try {
        $stmt = $pdo->prepare(
            'SELECT tutorial_completed, tutorial_skipped, tutorial_step FROM users WHERE id = :id LIMIT 1'
        );
        $stmt->execute(['id' => $userId]);
        $row = $stmt->fetch();
        if (!$row) {
            return [
                'tutorial_completed' => true,
                'tutorial_skipped' => false,
                'tutorial_step' => 'done',
            ];
        }
        return [
            'tutorial_completed' => (bool)(int)$row['tutorial_completed'],
            'tutorial_skipped' => (bool)(int)$row['tutorial_skipped'],
            'tutorial_step' => (string)($row['tutorial_step'] ?: 'welcome_macro'),
        ];
    } catch (Throwable) {
        return [
            'tutorial_completed' => true,
            'tutorial_skipped' => false,
            'tutorial_step' => 'done',
        ];
    }
}
