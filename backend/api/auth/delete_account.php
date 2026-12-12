<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/auth_helper.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);

try {
    $pdo = db();
    $uid = (int)$_SESSION['user_id'];

    if (isAdminUser($pdo, $uid)) {
        jsonError('Admin accounts cannot be deleted from settings.', 403);
    }

    $pdo->beginTransaction();
    $stmt = $pdo->prepare('DELETE FROM users WHERE id = :uid');
    $stmt->execute(['uid' => $uid]);
    $pdo->commit();

    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'],
            $params['domain'],
            $params['secure'],
            $params['httponly']
        );
    }
    session_destroy();

    jsonSuccess(['deleted' => true]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('Account deletion failed: ' . $error->getMessage());
    jsonError('Unable to delete account.', 500);
}
