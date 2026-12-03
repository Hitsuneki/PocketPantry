<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';

try {
    $uid = (int)$_SESSION['user_id'];
    $stmt = db()->prepare('SELECT u.id, u.username, p.cafe_name FROM users u LEFT JOIN player_profiles p ON p.user_id = u.id WHERE u.id = :id');
    $stmt->execute(['id' => $uid]);
    $user = $stmt->fetch();
    if (!$user) jsonError('Authentication required.', 401);
    jsonSuccess(['authenticated' => true, 'user' => ['id' => (int)$user['id'], 'username' => $user['username'], 'cafeName' => $user['cafe_name']]]);
} catch (Throwable $error) {
    jsonError('Unable to verify session.', 500);
}
