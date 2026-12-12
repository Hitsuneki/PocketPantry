<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../config/game_catalog.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);
$body = json_decode((string)file_get_contents('php://input'), true);
$row = cleanInt(is_array($body) ? ($body['row'] ?? null) : null, 0, 11);
$col = cleanInt(is_array($body) ? ($body['col'] ?? null) : null, 0, 11);
$slotIndex = cleanInt(is_array($body) ? ($body['slotIndex'] ?? null) : null, 0, 20);
if ($row === null || $col === null || $slotIndex === null) jsonError('Invalid appliance slot.', 400);

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    $stmt = $pdo->prepare('SELECT s.* FROM appliance_slots s JOIN appliances a ON a.id = s.appliance_id WHERE a.user_id = :uid AND a.row_index = :row AND a.col_index = :col AND s.slot_index = :idx');
    $stmt->execute(['uid' => $uid, 'row' => $row, 'col' => $col, 'idx' => $slotIndex]);
    $slot = $stmt->fetch();
    if (!$slot || !$slot['recipe_id']) jsonError('No active batch found.', 404);
    $complete = strtotime((string)$slot['completes_at']);
    if ($complete === false || time() < $complete) jsonError('Batch is still cooking.', 409);
    $recipe = GAME_RECIPES[$slot['recipe_id']] ?? null;
    if (!$recipe) jsonError('Recipe catalog entry missing.', 404);
    $stock = $pdo->prepare('INSERT INTO cafe_shelf_stock (user_id, recipe_id, quantity) VALUES (:uid, :rid, :qty) ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)');
    $stock->execute(['uid' => $uid, 'rid' => $slot['recipe_id'], 'qty' => (int)$recipe['batch_yield']]);
    $pdo->prepare('UPDATE appliance_slots SET recipe_id = NULL, started_at = NULL, completes_at = NULL WHERE appliance_id = :aid AND slot_index = :idx')
        ->execute(['aid' => (int)$slot['appliance_id'], 'idx' => $slotIndex]);
    $pdo->commit();
    jsonSuccess(['collected' => true, 'quantity' => (int)$recipe['batch_yield']]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to collect batch.', 500);
}
