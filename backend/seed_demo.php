<?php
declare(strict_types=1);
require_once __DIR__ . '/middleware/cors.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/helpers/response.php';

try {
    $pdo = db();
    $pdo->beginTransaction();
    $stmt = $pdo->prepare('SELECT id FROM users WHERE username = :username');
    $stmt->execute(['username' => 'baker_pip']);
    $uid = (int)($stmt->fetch()['id'] ?? 0);
    if (!$uid) {
        $insert = $pdo->prepare('INSERT INTO users (username, email, password_hash) VALUES (:username, :email, :password_hash)');
        $insert->execute([
            'username' => 'baker_pip',
            'email' => 'baker_pip@pocketpantry.local',
            'password_hash' => password_hash('password123', PASSWORD_DEFAULT),
        ]);
        $uid = (int)$pdo->lastInsertId();
    }
    $resetPassword = $pdo->prepare('UPDATE users SET password_hash = :password_hash WHERE id = :uid');
    $resetPassword->execute([
        'password_hash' => password_hash('password123', PASSWORD_DEFAULT),
        'uid' => $uid,
    ]);

    $profile = $pdo->prepare('INSERT INTO player_profiles (user_id, cafe_name, level, xp, gold, reputation) VALUES (:uid, :name, 1, 20, 320, 15) ON DUPLICATE KEY UPDATE cafe_name = VALUES(cafe_name)');
    $profile->execute(['uid' => $uid, 'name' => 'Pippin Hearth Café']);

    $tile = $pdo->prepare('INSERT INTO cafe_tiles (user_id, grid_type, row_idx, col_idx, swatch_id, object_type, facing) VALUES (:uid, \'floor\', :row, :col, :floor, :object, :facing) ON DUPLICATE KEY UPDATE swatch_id = VALUES(swatch_id), object_type = VALUES(object_type), facing = VALUES(facing)');
    foreach ([[2,2,'honey_oak','counter','S'],[5,4,'cream_checker','table','S'],[5,3,'cream_checker','chair','E'],[5,5,'cream_checker','chair','W'],[1,2,'honey_oak','oven','S']] as $item) {
        $tile->execute(['uid' => $uid, 'row' => $item[0], 'col' => $item[1], 'floor' => $item[2], 'object' => $item[3], 'facing' => $item[4]]);
    }

    $oven = $pdo->prepare('SELECT a.id FROM appliances a JOIN cafe_tiles t ON t.id = a.tile_id WHERE a.user_id = :uid AND t.row_idx = 1 AND t.col_idx = 2');
    $oven->execute(['uid' => $uid]);
    $ovenId = (int)($oven->fetch()['id'] ?? 0);
    if (!$ovenId) {
        $tileLookup = $pdo->prepare('SELECT id FROM cafe_tiles WHERE user_id = :uid AND grid_type = \'floor\' AND row_idx = 1 AND col_idx = 2');
        $tileLookup->execute(['uid' => $uid]);
        $tileId = (int)($tileLookup->fetch()['id'] ?? 0);
        $ovenInsert = $pdo->prepare('INSERT INTO appliances (user_id, tile_id, appliance_type, level) VALUES (:uid, :tile, \'oven\', 1)');
        $ovenInsert->execute(['uid' => $uid, 'tile' => $tileId ?: null]);
        $ovenId = (int)$pdo->lastInsertId();
    }
    $slot = $pdo->prepare('INSERT IGNORE INTO appliance_slots (appliance_id, slot_index, recipe_id, started_at, completes_at) VALUES (:aid, :idx, NULL, NULL, NULL)');
    $slot->execute(['aid' => $ovenId, 'idx' => 0]);
    $slot->execute(['aid' => $ovenId, 'idx' => 1]);

    $stock = $pdo->prepare('INSERT INTO cafe_shelf_stock (user_id, recipe_id, stock_qty, unit_price) VALUES (:uid, \'honeyberry_tart\', 8, 2) ON DUPLICATE KEY UPDATE stock_qty = 8');
    $stock->execute(['uid' => $uid]);

    foreach ([['satchel',500],['refrigerator',30],['woven_basket',20],['pantry_crate',25]] as $container) {
        $insert = $pdo->prepare('INSERT INTO storage_containers (user_id, container_type, max_capacity) VALUES (:uid, :type, :capacity) ON DUPLICATE KEY UPDATE max_capacity = VALUES(max_capacity)');
        $insert->execute(['uid' => $uid, 'type' => $container[0], 'capacity' => $container[1]]);
    }

    $itemInsert = $pdo->prepare('INSERT INTO inventory_items (user_id, item_id, category, storage_location, requires_cold, qty) VALUES (:uid, :item, \'ingredient\', \'satchel\', :cold, :qty) ON DUPLICATE KEY UPDATE qty = VALUES(qty)');
    foreach ([['honeyberry',8,1],['golden_wheat',10,0],['butter_pat',8,1],['roasted_beans',7,0],['oat_milk',8,1],['cinnamon_sugar',7,0],['starlight_mint',6,0]] as $item) {
        $itemInsert->execute(['uid' => $uid, 'item' => $item[0], 'qty' => $item[1], 'cold' => $item[2]]);
    }

    $unlock = $pdo->prepare('INSERT IGNORE INTO player_unlocks (user_id, unlock_type, code_id) VALUES (:uid, :type, :id)');
    foreach ([['recipe','honeyberry_tart'],['recipe','berry_tart']] as $value) {
        $unlock->execute(['uid' => $uid, 'type' => $value[0], 'id' => $value[1]]);
    }

    $plot = $pdo->prepare('INSERT IGNORE INTO garden_plots (user_id, plot_index) VALUES (:uid, :idx)');
    for ($idx = 0; $idx < 6; $idx++) $plot->execute(['uid' => $uid, 'idx' => $idx]);

    $staff = $pdo->prepare('INSERT INTO player_staff (user_id, staff_code, role, level, base_stamina, current_stamina, is_working) VALUES (:uid, :sid, :role, 1, 100, 100, :working) ON DUPLICATE KEY UPDATE role = VALUES(role)');
    foreach ([['pip','maid',1],['bramwell','cashier',0],['finch','waiter',1],['sage','chef',0]] as $member) {
        $staff->execute(['uid' => $uid, 'sid' => $member[0], 'role' => $member[1], 'working' => $member[2]]);
    }

    $pdo->commit();
    jsonSuccess(['seeded' => true, 'username' => 'baker_pip', 'password' => 'password123']);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to seed demo data.', 500);
}
