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
$stash = filter_var(is_array($body) ? ($body['stash'] ?? false) : false, FILTER_VALIDATE_BOOLEAN);
if ($row === null || $col === null) jsonError('Invalid appliance tile.', 400);

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    $find = $pdo->prepare('SELECT id FROM appliances WHERE user_id = :uid AND row_index = :row AND col_index = :col');
    $find->execute(['uid' => $uid, 'row' => $row, 'col' => $col]);
    $app = $find->fetch();
    if (!$app) jsonError('Appliance not found.', 404);
    $tile = $pdo->prepare('UPDATE cafe_tiles SET object_type = NULL WHERE user_id = :uid AND row_index = :row AND col_index = :col');
    if ($stash) $tile->execute(['uid' => $uid, 'row' => $row, 'col' => $col]);
    $pdo->commit();
    jsonSuccess(['stashed' => $stash]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to stash appliance.', 500);
}
