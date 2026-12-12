<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);
$body = json_decode((string)file_get_contents('php://input'), true);
$row = cleanInt(is_array($body) ? ($body['row'] ?? null) : null, 0, 11);
$col = cleanInt(is_array($body) ? ($body['col'] ?? null) : null, 0, 11);
if ($row === null || $col === null) jsonError('Invalid appliance tile.', 400);

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    $find = $pdo->prepare('SELECT id, level FROM appliances WHERE user_id = :uid AND row_index = :row AND col_index = :col');
    $find->execute(['uid' => $uid, 'row' => $row, 'col' => $col]);
    $app = $find->fetch();
    if (!$app) jsonError('Appliance not found.', 404);
    $level = (int)$app['level'];
    $cost = 80 + ($level - 1) * 65;
    $profile = $pdo->prepare('SELECT gold FROM player_profiles WHERE user_id = :uid');
    $profile->execute(['uid' => $uid]);
    $gold = (int)($profile->fetch()['gold'] ?? 0);
    if ($gold < $cost) jsonError('Not enough Gold.', 403);
    $pdo->prepare('UPDATE player_profiles SET gold = gold - :cost WHERE user_id = :uid')
        ->execute(['cost' => $cost, 'uid' => $uid]);
    $pdo->prepare('UPDATE appliances SET level = level + 1 WHERE id = :aid')
        ->execute(['aid' => (int)$app['id']]);
    $nextIndex = $level + 1;
    $pdo->prepare('INSERT IGNORE INTO appliance_slots (appliance_id, slot_index, recipe_id, started_at, completes_at) VALUES (:aid, :idx, NULL, NULL, NULL)')
        ->execute(['aid' => (int)$app['id'], 'idx' => $nextIndex]);
    $pdo->commit();
    jsonSuccess(['level' => $level + 1, 'goldSpent' => $cost]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to upgrade appliance.', 500);
}
