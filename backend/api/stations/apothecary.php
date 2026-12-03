<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);
$body = json_decode((string)file_get_contents('php://input'), true);
$items = is_array($body) ? ($body['items'] ?? []) : [];
if (!is_array($items) || count($items) < 2 || count($items) > 6) jsonError('Choose 2–6 items.', 400);
try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    foreach (array_count_values($items) as $itemId => $qty) {
        $check = $pdo->prepare('SELECT quantity FROM inventory_items WHERE user_id = :uid AND item_id = :item');
        $check->execute(['uid' => $uid, 'item' => $itemId]);
        $row = $check->fetch();
        if (!$row || (int)$row['quantity'] < $qty) jsonError('Not enough ingredients or runes.', 409);
        $pdo->prepare('UPDATE inventory_items SET quantity = quantity - :qty WHERE user_id = :uid AND item_id = :item')
            ->execute(['qty' => $qty, 'uid' => $uid, 'item' => $itemId]);
    }
    $pdo->prepare('INSERT INTO inventory_items (user_id, item_id, quantity, storage_type, requires_cold, freshness) VALUES (:uid, \'mooncap\', 1, \'satchel\', 1, 100) ON DUPLICATE KEY UPDATE quantity = quantity + 1')
        ->execute(['uid' => $uid]);
    $pdo->commit();
    jsonSuccess(['grant' => ['itemId' => 'mooncap', 'quantity' => 1]]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to synthesize.', 500);
}
