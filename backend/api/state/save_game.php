<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

$gameCatalog = require __DIR__ . '/../../config/game_catalog.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);

try {
    $body = json_decode((string)file_get_contents('php://input'), true, 512, JSON_THROW_ON_ERROR);
} catch (JsonException) {
    jsonError('Invalid JSON body.', 400);
}

if (!is_array($body)) jsonError('Invalid JSON body.', 400);
$state = $body['state'] ?? null;
if (!is_array($state) || !is_array($state['grid'] ?? null) || count($state['grid']) !== 12 || !is_array($state['player'] ?? null)) {
    jsonError('Invalid game state.', 400);
}
foreach ($state['grid'] as $row) {
    if (!is_array($row) || count($row) !== 12) jsonError('Invalid game grid.', 400);
    foreach ($row as $cell) {
        if (!is_array($cell)) jsonError('Invalid game tile.', 400);
        $themeId = $cell['theme_id'] ?? null;
        $variantId = $cell['variant_id'] ?? null;
        if ($themeId === null && $variantId === null) continue;

        $validVariant = false;
        foreach ($gameCatalog['themed_placeables'] as $item) {
            if (
                $item['theme_id'] === $themeId &&
                $item['variant_id'] === $variantId &&
                $item['base_type'] === ($cell['objectType'] ?? null)
            ) {
                $validVariant = true;
                break;
            }
        }
        if (!$validVariant) jsonError('Invalid themed café item.', 400);
    }
}

if (isset($state['wallSegments'])) {
    if (!is_array($state['wallSegments'])) jsonError('Invalid wall layout.', 400);
    foreach ($state['wallSegments'] as $segment => $swatchId) {
        if (
            !preg_match('/^(left|right)-(?:[0-9]|1[01])$/', (string)$segment) ||
            !in_array($swatchId, $gameCatalog['wall_swatches'], true)
        ) {
            jsonError('Invalid wall layout.', 400);
        }
    }
}

$player = $state['player'];
$level = cleanInt($player['level'] ?? null, 1, 100000);
$xp = cleanInt($player['xp'] ?? null, 0, 1000000000);
$gold = cleanInt($player['gold'] ?? null, 0, 1000000000);
$reputation = cleanInt($player['reputation'] ?? null, 0, 1000000000);
if ($level === null || $xp === null || $gold === null || $reputation === null) {
    jsonError('Invalid player profile values.', 400);
}

try {
    $stateJson = json_encode($state, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
} catch (JsonException) {
    jsonError('Game state could not be encoded.', 400);
}
if (strlen($stateJson) > 2_000_000) jsonError('Game state is too large to save.', 413);

$cafeName = cleanString($player['name'] ?? '', 80);
$activePetId = cleanString($state['equippedPetId'] ?? '', 50);
$cleanliness = array_key_exists('cleanliness', $state)
    ? cleanInt($state['cleanliness'], 0, 100)
    : null;
if (array_key_exists('cleanliness', $state) && $cleanliness === null) {
    jsonError('Invalid cleanliness value.', 400);
}

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];

    // Award progression coins once per discovery, with the unique ledger as the idempotency guard.
    $pdo->prepare('INSERT IGNORE INTO user_unlocked_themes(user_id,theme_id) VALUES(:uid,\'cozy_cartoon\')')->execute(['uid'=>$uid]);
    $profileLock=$pdo->prepare('SELECT level FROM player_profiles WHERE user_id=:uid FOR UPDATE');
    $profileLock->execute(['uid'=>$uid]); $oldLevel=(int)$profileLock->fetchColumn();
    $newDiscoveries=[];
    foreach (($state['firstDiscoveries'] ?? []) as $discoveryId=>$detail) {
        if (!(is_array($detail) && (!empty($detail['starter']) || !empty($detail['linkedOutput']))) && is_string($discoveryId) && preg_match('/^[a-zA-Z0-9_-]{1,128}$/',$discoveryId)) $newDiscoveries[]=$discoveryId;
    }
    $coinReward=0;
    $discoveryInsert=$pdo->prepare('INSERT IGNORE INTO user_progression_discoveries(user_id,discovery_id) VALUES(:uid,:discovery)');
    foreach ($newDiscoveries as $discoveryId) { $discoveryInsert->execute(['uid'=>$uid,'discovery'=>$discoveryId]); if($discoveryInsert->rowCount()===1) $coinReward+=2; }
    for($lv=max(1,$oldLevel)+1;$lv<=$level;$lv++) $coinReward += in_array($lv,[5,10,15,20],true) ? 10 : 5;
    if($coinReward>0) $pdo->prepare('UPDATE users SET platinum_coins=platinum_coins+:coins WHERE id=:uid')->execute(['coins'=>$coinReward,'uid'=>$uid]);

    $save = $pdo->prepare('INSERT INTO player_game_saves (user_id, state_json) VALUES (:uid, :state) ON DUPLICATE KEY UPDATE state_json = VALUES(state_json)');
    $save->execute(['uid' => $uid, 'state' => $stateJson]);

    $profileSql = 'UPDATE player_profiles SET cafe_name = COALESCE(NULLIF(:cafe_name, \'\'), cafe_name), level = :level, xp = :xp, gold = :gold, reputation = :reputation, active_pet_id = :active_pet_id';
    $profileParams = [
        'cafe_name' => $cafeName,
        'level' => $level,
        'xp' => $xp,
        'gold' => $gold,
        'reputation' => $reputation,
        'active_pet_id' => $activePetId !== '' ? $activePetId : null,
        'uid' => $uid,
    ];
    if ($cleanliness !== null) {
        $profileSql .= ', cleanliness = :cleanliness';
        $profileParams['cleanliness'] = $cleanliness;
    }
    $profileSql .= ' WHERE user_id = :uid';
    $pdo->prepare($profileSql)->execute($profileParams);
    $pdo->commit();

    $coins=$pdo->prepare('SELECT platinum_coins FROM users WHERE id=:uid'); $coins->execute(['uid'=>$uid]);
    jsonSuccess(['saved' => true, 'platinum_coins'=>(int)$coins->fetchColumn(), 'platinum_awarded'=>$coinReward]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('Game state save failed: ' . $error->getMessage());
    jsonError('Unable to save game state.', 500);
}
