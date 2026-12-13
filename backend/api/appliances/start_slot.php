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
$recipeId = cleanString(is_array($body) ? ($body['recipeId'] ?? '') : '', 64);
if ($row === null || $col === null || $slotIndex === null || $recipeId === '') jsonError('Invalid appliance job.', 400);

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    $app = $pdo->prepare('SELECT a.id, a.appliance_type, a.level, p.level AS player_level, u.is_dev, u.dev_unlocks_active FROM appliances a JOIN player_profiles p ON p.user_id=a.user_id JOIN users u ON u.id=a.user_id WHERE a.user_id = :uid AND a.row_index = :row AND a.col_index = :col');
    $app->execute(['uid' => $uid, 'row' => $row, 'col' => $col]);
    $appliance = $app->fetch();
    if (!$appliance) jsonError('Appliance not found.', 404);
    $requiredLevel = $appliance['appliance_type'] === 'stove' ? 5 : ($appliance['appliance_type'] === 'microwave' ? 10 : 0);
    $devBypass = (int)$appliance['is_dev'] === 1 && (int)$appliance['dev_unlocks_active'] === 1;
    if ((int)$appliance['player_level'] < $requiredLevel && !$devBypass) jsonError('This appliance unlocks at level '.$requiredLevel.'.', 403);
    $catalog = GAME_RECIPES[$recipeId] ?? null;
    if (!$catalog) jsonError('Recipe is not unlocked.', 404);

    $unlock = $pdo->prepare('SELECT 1 FROM player_unlocks WHERE user_id = :uid AND unlock_type = \'recipe\' AND unlock_id = :rid');
    $unlock->execute(['uid' => $uid, 'rid' => $recipeId]);
    if (!$unlock->fetch()) jsonError('Recipe is locked.', 403);

    $chef = $pdo->prepare('SELECT level FROM player_staff WHERE user_id = :uid AND role = \'Chef\' AND hired = 1 AND status <> \'Resting\'');
    $chef->execute(['uid' => $uid]);
    $chefLevel = (int)($chef->fetch()['level'] ?? 0);
    $reduction = $chefLevel > 0 ? min(30, 2 + ($chefLevel - 1) * 0.5) : 0;
    $duration = max(3, (int)round(((int)$catalog['duration']) * (1 - $reduction / 100)));

    $update = $pdo->prepare('UPDATE appliance_slots SET recipe_id = :rid, started_at = NOW(), completes_at = DATE_ADD(NOW(), INTERVAL :seconds SECOND) WHERE appliance_id = :aid AND slot_index = :idx');
    $update->bindValue('rid', $recipeId);
    $update->bindValue('seconds', $duration, PDO::PARAM_INT);
    $update->bindValue('aid', (int)$appliance['id'], PDO::PARAM_INT);
    $update->bindValue('idx', $slotIndex, PDO::PARAM_INT);
    $update->execute();
    if ($update->rowCount() !== 1) jsonError('Appliance slot is unavailable.', 409);
    $pdo->commit();
    jsonSuccess(['started' => true, 'durationSeconds' => $duration]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to start appliance job.', 500);
}
