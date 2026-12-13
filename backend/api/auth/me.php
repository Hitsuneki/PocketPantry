<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/auth_helper.php';

try {
    $uid = (int)$_SESSION['user_id'];
    $pdo = db();
    $stmt = $pdo->prepare('SELECT u.id, u.username, p.cafe_name FROM users u LEFT JOIN player_profiles p ON p.user_id = u.id WHERE u.id = :id');
    $stmt->execute(['id' => $uid]);
    $user = $stmt->fetch();
    if (!$user) jsonError('Authentication required.', 401);
    $access = getUserAccessFlags($pdo, $uid);
    $role = $access['role'];
    $tutorial = getUserTutorialState($pdo, $uid);
    $_SESSION['role'] = $role;
    jsonSuccess([
        'authenticated' => true,
        'user' => [
            'id' => (int)$user['id'],
            'username' => $user['username'],
            'cafeName' => $user['cafe_name'],
            'role' => $role,
            'isAdmin' => $access['is_admin'],
            'is_dev' => $access['is_dev'] ? 1 : 0,
            'dev_unlocks_active' => $access['dev_unlocks_active'] ? 1 : 0,
            'tutorial_completed' => $tutorial['tutorial_completed'],
            'tutorial_skipped' => $tutorial['tutorial_skipped'],
            'tutorial_step' => $tutorial['tutorial_step'],
        ],
    ]);
} catch (Throwable $error) {
    jsonError('Unable to verify session.', 500);
}
