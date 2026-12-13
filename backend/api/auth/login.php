<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';
require_once __DIR__ . '/../../helpers/auth_helper.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);
$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body)) jsonError('Invalid JSON body.', 400);
$username = cleanString($body['username'] ?? '', 64);
$password = is_string($body['password'] ?? null) ? (string)$body['password'] : '';
if ($username === '' || $password === '') jsonError('Username and password are required.', 400);

try {
    $pdo = db();
    $stmt = $pdo->prepare('SELECT u.id, u.username, u.password_hash, p.cafe_name FROM users u LEFT JOIN player_profiles p ON p.user_id = u.id WHERE u.username = :username');
    $stmt->execute(['username' => $username]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($password, (string)$user['password_hash'])) {
        jsonError('Invalid username or password.', 401);
    }
    $access = getUserAccessFlags($pdo, (int)$user['id']);
    $role = $access['role'];
    $tutorial = getUserTutorialState($pdo, (int)$user['id']);
    if (session_status() !== PHP_SESSION_ACTIVE) session_start();
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$user['id'];
    $_SESSION['username'] = $user['username'];
    $_SESSION['role'] = $role;
    jsonSuccess([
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
    jsonError('Unable to sign in.', 500);
}
