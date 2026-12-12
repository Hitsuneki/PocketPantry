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
