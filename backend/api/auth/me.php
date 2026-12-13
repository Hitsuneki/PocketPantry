<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/auth_helper.php';

try {
    $uid = (int)$_SESSION['user_id'];
    $pdo = db();
    $stmt = $pdo->prepare('SELECT u.id, u.username, u.is_dev, p.cafe_name FROM users u LEFT JOIN player_profiles p ON p.user_id = u.id WHERE u.id = :id');
    $stmt->execute(['id' => $uid]);
    $user = $stmt->fetch();
    if (!$user) jsonError('Authentication required.', 401);
    $role = getUserRole($pdo, $uid);
    $tutorial = getUserTutorialState($pdo, $uid);
    $_SESSION['role'] = $role;
    jsonSuccess([
        'authenticated' => true,
        'user' => [
            'id' => (int)$user['id'],
            'username' => $user['username'],
            'cafeName' => $user['cafe_name'],
            'role' => $role,
            'isAdmin' => $role === 'admin',
            'is_dev' => (int)$user['is_dev'],
            'tutorial_completed' => $tutorial['tutorial_completed'],
            'tutorial_skipped' => $tutorial['tutorial_skipped'],
            'tutorial_step' => $tutorial['tutorial_step'],
        ],
    ]);
} catch (Throwable $error) {
    jsonError('Unable to verify session.', 500);
}
