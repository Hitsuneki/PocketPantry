<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);
$body = json_decode((string)file_get_contents('php://input'), true);
$action = cleanString(is_array($body) ? ($body['action'] ?? '') : '', 16);
if (!in_array($action, ['buy','refresh'], true)) jsonError('Invalid market action.', 400);

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    if ($action === 'refresh') {
        $cost = 50;
        $profile = $pdo->prepare('SELECT gold FROM player_profiles WHERE user_id = :uid');
        $profile->execute(['uid' => $uid]);
        $gold = (int)($profile->fetch()['gold'] ?? 0);
        if ($gold < $cost) jsonError('Not enough Gold.', 403);
        $pdo->prepare('UPDATE player_profiles SET gold = gold - :cost WHERE user_id = :uid')
            ->execute(['cost' => $cost, 'uid' => $uid]);
        $pdo->commit();
        jsonSuccess(['refreshed' => true, 'goldSpent' => $cost]);
    }
    $itemId = cleanString($body['itemId'] ?? '', 64);
    $quantity = cleanInt($body['quantity'] ?? null, 1, 100);
    $cost = cleanInt($body['cost'] ?? null, 1, 10000);
    if ($itemId === '' || $quantity === null || $cost === null) jsonError('Invalid market bundle.', 400);
    $profile = $pdo->prepare('SELECT gold FROM player_profiles WHERE user_id = :uid');
    $profile->execute(['uid' => $uid]);
    $gold = (int)($profile->fetch()['gold'] ?? 0);
    if ($gold < $cost) jsonError('Not enough Gold.', 403);
    $pdo->prepare('UPDATE player_profiles SET gold = gold - :cost WHERE user_id = :uid')
        ->execute(['cost' => $cost, 'uid' => $uid]);
    $inventory = $pdo->prepare('INSERT INTO inventory_items (user_id, item_id, quantity, storage_type, requires_cold, freshness) VALUES (:uid, :item, :qty, \'satchel\', 0, 100) ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)');
    $inventory->execute(['uid' => $uid, 'item' => $itemId, 'qty' => $quantity]);
    $pdo->commit();
    jsonSuccess(['purchased' => true, 'itemId' => $itemId, 'quantity' => $quantity]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to complete market purchase.', 500);
}
