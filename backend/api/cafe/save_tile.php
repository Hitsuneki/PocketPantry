<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);
$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body)) jsonError('Invalid JSON body.', 400);
$row = cleanInt($body['row'] ?? null, 0, 11);
$col = cleanInt($body['col'] ?? null, 0, 11);
$action = cleanString($body['action'] ?? '', 16);
$object = cleanString($body['objectType'] ?? '', 64);
$facing = cleanString($body['facing'] ?? 'S', 1);
$floor = cleanString($body['floorSwatch'] ?? '', 64);
if ($row === null || $col === null || !in_array($action, ['place','move','rotate','remove','floor','wall'], true)) jsonError('Invalid tile action.', 400);
if (!in_array($facing, ['N','S','E','W'], true)) jsonError('Invalid facing.', 400);

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    if ($action === 'floor') {
        $pdo->prepare('UPDATE cafe_tiles SET floor_swatch = :floor WHERE user_id = :uid AND row_index = :row AND col_index = :col')
            ->execute(['floor' => $floor ?: 'honey_oak', 'uid' => $uid, 'row' => $row, 'col' => $col]);
    } elseif ($action === 'remove') {
        $pdo->prepare('UPDATE cafe_tiles SET object_type = NULL WHERE user_id = :uid AND row_index = :row AND col_index = :col')
            ->execute(['uid' => $uid, 'row' => $row, 'col' => $col]);
    } elseif ($action === 'rotate') {
        $pdo->prepare('UPDATE cafe_tiles SET facing = :facing WHERE user_id = :uid AND row_index = :row AND col_index = :col')
            ->execute(['facing' => $facing, 'uid' => $uid, 'row' => $row, 'col' => $col]);
    } else {
        $pdo->prepare('UPDATE cafe_tiles SET object_type = NULL WHERE user_id = :uid AND row_index = :row AND col_index = :col')
            ->execute(['uid' => $uid, 'row' => $row, 'col' => $col]);
        $insert = $pdo->prepare('INSERT INTO cafe_tiles (user_id, row_index, col_index, floor_swatch, object_type, facing) VALUES (:uid, :row, :col, COALESCE((SELECT floor_swatch FROM cafe_tiles WHERE user_id = :uid2 AND row_index = :row2 AND col_index = :col2), \'honey_oak\'), :object, :facing) ON DUPLICATE KEY UPDATE object_type = VALUES(object_type), facing = VALUES(facing)');
        $insert->execute(['uid' => $uid, 'uid2' => $uid, 'row' => $row, 'row2' => $row, 'col' => $col, 'col2' => $col, 'object' => $object, 'facing' => $facing]);
    }
    $pdo->commit();
    jsonSuccess(['saved' => true]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to save tile.', 500);
}
