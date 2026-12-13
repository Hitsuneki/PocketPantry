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
