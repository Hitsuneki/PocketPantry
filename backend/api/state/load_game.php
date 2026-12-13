<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/garden_helper.php';
require_once __DIR__ . '/../../helpers/auth_helper.php';

try {
    $uid = (int)$_SESSION['user_id'];
    $pdo = db();
    syncGardenOvergrowth($pdo, $uid);

    $snapshot = $pdo->prepare('SELECT state_json FROM player_game_saves WHERE user_id = :uid');
    $snapshot->execute(['uid' => $uid]);
    $snapshotJson = $snapshot->fetchColumn();
    $stateSnapshot = is_string($snapshotJson) ? json_decode($snapshotJson, true, 512, JSON_THROW_ON_ERROR) : null;

    $profile = $pdo->prepare('SELECT p.cafe_name AS display_name, p.level, p.xp, 100 AS xp_to_next, p.gold, p.reputation, p.cleanliness, p.active_pet_id, p.entrance_pos, p.exit_pos, u.platinum_coins, u.is_dev, u.dev_unlocks_active FROM player_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id = :uid');
    $profile->execute(['uid' => $uid]);
    $profileRow = $profile->fetch() ?: [];
    $access = getUserAccessFlags($pdo, $uid);
    $profileRow['role'] = $access['role'];
    $profileRow['is_admin'] = $access['is_admin'] ? 1 : 0;
    $profileRow['is_dev'] = $access['is_dev'] ? 1 : 0;
    $profileRow['dev_unlocks_active'] = $access['dev_unlocks_active'] ? 1 : 0;
    $entrancePos = !empty($profileRow['entrance_pos']) ? json_decode((string)$profileRow['entrance_pos'], true) : null;
    $exitPos = !empty($profileRow['exit_pos']) ? json_decode((string)$profileRow['exit_pos'], true) : null;
    unset($profileRow['entrance_pos'], $profileRow['exit_pos']);

    $stainStmt = $pdo->prepare('SELECT stain_key, row_idx, col_idx, stain_variant FROM cafe_stains WHERE user_id = :uid');
    $stainStmt->execute(['uid' => $uid]);
    $stainRows = $stainStmt->fetchAll();

    $tiles = $pdo->prepare("SELECT row_idx AS row_index, col_idx AS col_index, swatch_id AS floor_swatch, object_type, facing FROM cafe_tiles WHERE user_id = :uid AND grid_type = 'floor'");
    $tiles->execute(['uid' => $uid]);
    $tileRows = $tiles->fetchAll();

    $wall = $pdo->prepare("SELECT swatch_id FROM cafe_tiles WHERE user_id = :uid AND grid_type = 'wall' ORDER BY row_idx, col_idx LIMIT 1");
    $wall->execute(['uid' => $uid]);
    $wallSwatch = $wall->fetchColumn() ?: null;

    $appliances = $pdo->prepare("SELECT t.row_idx AS row_index, t.col_idx AS col_index, a.appliance_type, a.level, s.slot_index, s.recipe_id, s.started_at, s.completes_at, s.status, s.batch_yield FROM appliances a JOIN cafe_tiles t ON t.id = a.tile_id AND t.user_id = a.user_id LEFT JOIN appliance_slots s ON s.appliance_id = a.id WHERE a.user_id = :uid AND a.is_stashed = 0");
    $appliances->execute(['uid' => $uid]);
    $applianceRows = $appliances->fetchAll();

    $stock = $pdo->prepare('SELECT recipe_id, stock_qty AS quantity FROM cafe_shelf_stock WHERE user_id = :uid');
    $stock->execute(['uid' => $uid]);
    $stockRows = $stock->fetchAll();

    $containers = $pdo->prepare('SELECT container_type, max_capacity FROM storage_containers WHERE user_id = :uid');
    $containers->execute(['uid' => $uid]);
    $containerRows = $containers->fetchAll();

    $inventory = $pdo->prepare("SELECT item_id, qty AS quantity, storage_location AS storage_type, requires_cold, 100 AS freshness, expires_at, category FROM inventory_items WHERE user_id = :uid");
    $inventory->execute(['uid' => $uid]);
    $inventoryRows = $inventory->fetchAll();

    $plots = $pdo->prepare('SELECT plot_index, seed_id, planted_at, harvest_at, is_watered AS tended, status FROM garden_plots WHERE user_id = :uid ORDER BY plot_index');
    $plots->execute(['uid' => $uid]);
    $plotRows = $plots->fetchAll();

    $staff = $pdo->prepare("SELECT staff_code AS staff_id, role, level, current_stamina AS stamina, ROUND(base_stamina * (1 + (level - 1) * 0.01)) AS max_stamina, 1 AS hired, IF(is_working = 1, 'Working', 'Resting') AS status, xp, tips_earned FROM player_staff WHERE user_id = :uid");
    $staff->execute(['uid' => $uid]);
    $staffRows = $staff->fetchAll();

    $tutorialState = getUserTutorialState($pdo, $uid);
    $themeStmt = $pdo->prepare('SELECT theme_id FROM user_unlocked_themes WHERE user_id=:uid');
    $themeStmt->execute(['uid'=>$uid]);
    $boardStmt = $pdo->prepare('SELECT set_id FROM user_task_board_bonuses WHERE user_id=:uid');
    $boardStmt->execute(['uid'=>$uid]);

    jsonSuccess([
        'tutorial_completed' => $tutorialState['tutorial_completed'],
        'tutorial_skipped' => $tutorialState['tutorial_skipped'],
        'tutorial_step' => $tutorialState['tutorial_step'],
        'game' => [
            'profile' => $profileRow,
            'unlockedThemes' => array_column($themeStmt->fetchAll(), 'theme_id'),
            'taskBoardBonuses' => array_column($boardStmt->fetchAll(), 'set_id'),
            'tutorial' => $tutorialState,
            'stateSnapshot' => is_array($stateSnapshot) ? $stateSnapshot : null,
            'tiles' => $tileRows,
            'wallSwatch' => $wallSwatch,
            'appliances' => $applianceRows,
            'shelfStock' => $stockRows,
            'storageContainers' => $containerRows,
            'inventoryItems' => $inventoryRows,
            'gardenPlots' => $plotRows,
            'garden' => fetchGardenSnapshot($pdo, $uid),
            'entrancePos' => is_array($entrancePos) ? $entrancePos : null,
            'exitPos' => is_array($exitPos) ? $exitPos : null,
            'stains' => $stainRows,
            'staff' => $staffRows,
        ],
    ]);
} catch (Throwable $error) {
    error_log('Game state load failed: ' . $error->getMessage());
    jsonError('Unable to load café state.', 500);
}
