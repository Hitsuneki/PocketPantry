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
$object = cleanString($body['objectType'] ?? '', 50);
$facing = cleanString($body['facing'] ?? 'S', 1);
$swatch = cleanString($body['floorSwatch'] ?? '', 50);
if ($row === null || $col === null || !in_array($action, ['place','move','rotate','remove','floor','wall'], true)) jsonError('Invalid tile action.', 400);
if (!in_array($facing, ['N','S','E','W'], true)) jsonError('Invalid facing.', 400);

$placeableObjects = [
    'table', 'chair', 'counter', 'oven', 'coffee_machine', 'microwave',
    'refrigerator', 'woven_basket', 'pantry_crate',
];
$floorSwatches = ['honey_oak', 'cream_checker', 'moss_flagstone', 'terracotta_tile', 'amethyst_mosaic'];
$wallSwatches = ['parchment_wainscot', 'sage_cottage', 'berry_blossom', 'twilight_stucco'];
$gridType = $action === 'wall' ? 'wall' : 'floor';
if ($gridType === 'wall' && $row > 6) jsonError('Invalid wall tile coordinates.', 400);
if (in_array($action, ['place', 'move'], true) && !in_array($object, $placeableObjects, true)) {
    jsonError('Invalid placeable object.', 400);
}
if ($action === 'floor' && !in_array($swatch, $floorSwatches, true)) jsonError('Invalid floor swatch.', 400);
if ($action === 'wall' && !in_array($swatch, $wallSwatches, true)) jsonError('Invalid wall swatch.', 400);

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    $find = $pdo->prepare('SELECT id, swatch_id, object_type FROM cafe_tiles WHERE user_id = :uid AND grid_type = :grid_type AND row_idx = :row AND col_idx = :col FOR UPDATE');
    $find->execute(['uid' => $uid, 'grid_type' => $gridType, 'row' => $row, 'col' => $col]);
    $tile = $find->fetch();

    if (in_array($action, ['place', 'move'], true)) {
        if ($tile && $tile['object_type'] !== null) {
            $pdo->rollBack();
            jsonError('That tile is already occupied.', 409);
        }
        if ($tile) {
            $tileId = (int)$tile['id'];
            $pdo->prepare('UPDATE cafe_tiles SET object_type = :object, facing = :facing WHERE id = :id AND user_id = :uid')
                ->execute(['object' => $object, 'facing' => $facing, 'id' => (int)$tile['id'], 'uid' => $uid]);
        } else {
            $pdo->prepare('INSERT INTO cafe_tiles (user_id, grid_type, row_idx, col_idx, swatch_id, object_type, facing) VALUES (:uid, :grid_type, :row, :col, :swatch, :object, :facing)')
                ->execute([
                    'uid' => $uid,
                    'grid_type' => $gridType,
                    'row' => $row,
                    'col' => $col,
                    'swatch' => $gridType === 'wall' ? 'parchment_wainscot' : 'honey_oak',
                    'object' => $object,
                    'facing' => $facing,
                ]);
            $tileId = (int)$pdo->lastInsertId();
        }
        if (in_array($object, ['oven', 'coffee_machine', 'microwave'], true)) {
            $existingAppliance = $pdo->prepare('SELECT id FROM appliances WHERE user_id = :uid AND tile_id = :tile_id AND is_stashed = 0 LIMIT 1');
            $existingAppliance->execute(['uid' => $uid, 'tile_id' => $tileId]);
            if (!$existingAppliance->fetch()) {
                $pdo->prepare('INSERT INTO appliances (user_id, tile_id, appliance_type, level) VALUES (:uid, :tile_id, :type, 1)')
                    ->execute(['uid' => $uid, 'tile_id' => $tileId, 'type' => $object]);
                $applianceId = (int)$pdo->lastInsertId();
                $slot = $pdo->prepare('INSERT INTO appliance_slots (appliance_id, slot_index, recipe_id, started_at, completes_at) VALUES (:appliance_id, :slot_index, NULL, NULL, NULL)');
                $slot->execute(['appliance_id' => $applianceId, 'slot_index' => 0]);
                $slot->execute(['appliance_id' => $applianceId, 'slot_index' => 1]);
            }
        }
    } elseif ($action === 'wall') {
        $pdo->prepare('UPDATE cafe_tiles SET swatch_id = :swatch WHERE user_id = :uid AND grid_type = \'wall\'')
            ->execute(['swatch' => $swatch, 'uid' => $uid]);
        $wallTiles = $pdo->prepare('SELECT id FROM cafe_tiles WHERE user_id = :uid AND grid_type = \'wall\' LIMIT 1');
        $wallTiles->execute(['uid' => $uid]);
        if (!$wallTiles->fetch()) {
            $pdo->prepare('INSERT INTO cafe_tiles (user_id, grid_type, row_idx, col_idx, swatch_id) VALUES (:uid, \'wall\', 0, 0, :swatch)')
                ->execute(['uid' => $uid, 'swatch' => $swatch]);
        }
    } elseif ($action === 'floor') {
        if ($tile) {
            $pdo->prepare('UPDATE cafe_tiles SET swatch_id = :swatch WHERE id = :id AND user_id = :uid')
                ->execute(['swatch' => $swatch, 'id' => (int)$tile['id'], 'uid' => $uid]);
        } else {
            $pdo->prepare('INSERT INTO cafe_tiles (user_id, grid_type, row_idx, col_idx, swatch_id) VALUES (:uid, :grid_type, :row, :col, :swatch)')
                ->execute(['uid' => $uid, 'grid_type' => $gridType, 'row' => $row, 'col' => $col, 'swatch' => $swatch]);
        }
    } elseif ($action === 'rotate') {
        if (!$tile || $tile['object_type'] === null) {
            $pdo->rollBack();
            jsonError('No placed object exists on that tile.', 404);
        }
        $pdo->prepare('UPDATE cafe_tiles SET facing = :facing WHERE id = :id AND user_id = :uid')
            ->execute(['facing' => $facing, 'id' => (int)$tile['id'], 'uid' => $uid]);
    } else {
        if ($tile) {
            $pdo->prepare('UPDATE cafe_tiles SET object_type = NULL, facing = \'S\' WHERE id = :id AND user_id = :uid')
                ->execute(['id' => (int)$tile['id'], 'uid' => $uid]);
        }
    }
    $pdo->commit();
    jsonSuccess(['saved' => true]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('Café tile save failed: ' . $error->getMessage());
    jsonError('Unable to save tile.', 500);
}
