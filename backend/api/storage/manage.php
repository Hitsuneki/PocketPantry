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
$itemId = cleanString(is_array($body) ? ($body['itemId'] ?? '') : '', 64);
$target = cleanString(is_array($body) ? ($body['target'] ?? '') : '', 32);

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    if ($action === 'compost') {
        $sumStmt = $pdo->prepare('SELECT COALESCE(SUM(qty), 0) AS total_spoiled FROM inventory_items WHERE user_id = :uid AND category = \'spoiled\'');
        $sumStmt->execute(['uid' => $uid]);
        $spoiledCount = (int)$sumStmt->fetch()['total_spoiled'];
        $pdo->prepare('DELETE FROM inventory_items WHERE user_id = :uid AND category = \'spoiled\'')
            ->execute(['uid' => $uid]);
        if ($spoiledCount > 0) {
            $pdo->prepare('UPDATE player_profiles SET compost_points = compost_points + :pts WHERE user_id = :uid')
                ->execute(['pts' => $spoiledCount * 35, 'uid' => $uid]);
        }
        $pdo->commit();
        jsonSuccess(['composted' => true, 'addedCompostPoints' => $spoiledCount * 35]);
    }
    if (!in_array($target, ['satchel','fridge','basket','pantry'], true) || $itemId === '') jsonError('Invalid storage transfer.', 400);

    $item = $pdo->prepare('SELECT quantity, requires_cold FROM inventory_items WHERE user_id = :uid AND item_id = :item');
    $item->execute(['uid' => $uid, 'item' => $itemId]);
    $row = $item->fetch();
    if (!$row) jsonError('Item not found.', 404);
    $qty = (int)$row['quantity'];

    $container = $pdo->prepare('SELECT max_capacity FROM storage_containers WHERE user_id = :uid AND container_type = :type');
    $type = $target === 'fridge' ? 'refrigerator' : ($target === 'basket' ? 'woven_basket' : ($target === 'pantry' ? 'pantry_crate' : 'satchel'));
    $container->execute(['uid' => $uid, 'type' => $type]);
    $capacity = (int)($container->fetch()['max_capacity'] ?? 500);
    $usedStmt = $pdo->prepare('SELECT COALESCE(SUM(quantity),0) AS used_qty FROM inventory_items WHERE user_id = :uid AND storage_type = :type');
    $usedStmt->execute(['uid' => $uid, 'type' => $target]);
    $used = (int)$usedStmt->fetch()['used_qty'];
    if ($used + $qty > $capacity) jsonError('Storage capacity is full.', 409);

    $expires = ($target !== 'fridge' && (int)$row['requires_cold'] === 1) ? 'DATE_ADD(NOW(), INTERVAL 10 MINUTE)' : 'NULL';
    $pdo->prepare("UPDATE inventory_items SET storage_type = :target, expires_at = {$expires}, freshness = 100 WHERE user_id = :uid AND item_id = :item")
        ->execute(['target' => $target, 'uid' => $uid, 'item' => $itemId]);
    $pdo->commit();
    jsonSuccess(['storedIn' => $target]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to manage storage.', 500);
}
