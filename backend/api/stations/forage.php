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
$plot = cleanInt(is_array($body) ? ($body['plotIndex'] ?? null) : null, 0, 5);
if (!in_array($action, ['plant','water','harvest','thicket'], true) || ($action !== 'thicket' && $plot === null)) jsonError('Invalid forage action.', 400);

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    if ($action === 'thicket') {
        $pdo->prepare('INSERT INTO inventory_items (user_id, item_id, quantity, storage_type, requires_cold, freshness) VALUES (:uid, \'honeyberry\', 2, \'satchel\', 1, 100) ON DUPLICATE KEY UPDATE quantity = quantity + 2')
            ->execute(['uid' => $uid]);
        $pdo->commit();
        jsonSuccess(['foraged' => true, 'itemId' => 'honeyberry', 'quantity' => 2]);
    }
    $seedId = cleanString($body['seedId'] ?? '', 64);
    $find = $pdo->prepare('SELECT * FROM garden_plots WHERE user_id = :uid AND plot_index = :plot');
    $find->execute(['uid' => $uid, 'plot' => $plot]);
    $row = $find->fetch();
    if (!$row) jsonError('Garden plot not found.', 404);
    if ($action === 'plant') {
        if ($seedId === '') jsonError('Seed is required.', 400);
        $pdo->prepare('UPDATE garden_plots SET seed_id = :seed, planted_at = NOW(), harvest_at = DATE_ADD(NOW(), INTERVAL 30 SECOND), tended = 0 WHERE user_id = :uid AND plot_index = :plot')
            ->execute(['seed' => $seedId, 'uid' => $uid, 'plot' => $plot]);
    } elseif ($action === 'water') {
        $pdo->prepare('UPDATE garden_plots SET tended = 1, harvest_at = FROM_UNIXTIME(GREATEST(UNIX_TIMESTAMP(NOW()), FLOOR(UNIX_TIMESTAMP(planted_at) + (UNIX_TIMESTAMP(harvest_at) - UNIX_TIMESTAMP(planted_at)) * 0.75))) WHERE user_id = :uid AND plot_index = :plot')
            ->execute(['uid' => $uid, 'plot' => $plot]);
    } else {
        if (strtotime((string)$row['harvest_at']) > time()) jsonError('Crop is not ready.', 409);
        $pdo->prepare('UPDATE garden_plots SET seed_id = NULL, planted_at = NULL, harvest_at = NULL, tended = 0 WHERE user_id = :uid AND plot_index = :plot')
            ->execute(['uid' => $uid, 'plot' => $plot]);
    }
    $pdo->commit();
    jsonSuccess(['action' => $action, 'plotIndex' => $plot]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to update garden plot.', 500);
}
