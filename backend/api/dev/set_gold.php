<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);

try {
    $body = json_decode((string)file_get_contents('php://input'), true, 512, JSON_THROW_ON_ERROR);
} catch (JsonException) {
    jsonError('Invalid JSON body.', 400);
}

if (!is_array($body)) jsonError('Invalid JSON body.', 400);

$gold = cleanInt($body['gold'] ?? null, 0, 1_000_000_000);
if ($gold === null) {
    jsonError('Gold must be a whole number between 0 and 1,000,000,000.', 400);
}

try {
    $pdo = db();
    $uid = (int)$_SESSION['user_id'];

    $devCheck=$pdo->prepare('SELECT is_dev FROM users WHERE id=:uid'); $devCheck->execute(['uid'=>$uid]);
    if ((int)$devCheck->fetchColumn() !== 1) jsonError('Forbidden: developer access required.', 403);

    $pdo->beginTransaction();

    $profile = $pdo->prepare('UPDATE player_profiles SET gold = :gold WHERE user_id = :uid');
    $profile->execute(['gold' => $gold, 'uid' => $uid]);

    $snapStmt = $pdo->prepare('SELECT state_json FROM player_game_saves WHERE user_id = :uid FOR UPDATE');
    $snapStmt->execute(['uid' => $uid]);
    $snapJson = $snapStmt->fetchColumn();
    if (is_string($snapJson) && $snapJson !== '') {
        $decoded = json_decode($snapJson, true);
        if (is_array($decoded) && is_array($decoded['player'] ?? null)) {
            $decoded['player']['gold'] = $gold;
            $updatedJson = json_encode($decoded, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
            $saveStmt = $pdo->prepare('UPDATE player_game_saves SET state_json = :state WHERE user_id = :uid');
            $saveStmt->execute(['state' => $updatedJson, 'uid' => $uid]);
        }
    }

    $pdo->commit();
    jsonSuccess(['gold' => $gold]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('Admin set_gold failed: ' . $error->getMessage());
    jsonError('Unable to update gold.', 500);
}
